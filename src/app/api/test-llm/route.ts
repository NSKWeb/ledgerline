import type { NextRequest } from "next/server";
import { providerConfig } from "@/lib/storage";
import { mergeServerConfig } from "@/lib/serverConfig";
import type { LLMConfig } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request: NextRequest) {
  let body: { config?: LLMConfig };
  try {
    body = (await request.json()) as { config?: LLMConfig };
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const config = mergeServerConfig(providerConfig(body.config ?? ({} as LLMConfig)));
  const apiKey = config.apiKey.trim();

  if (!apiKey) {
    return Response.json({ error: "No API key configured. Set one or add a server key." }, { status: 400 });
  }
  if (!config.baseUrl) {
    return Response.json({ error: "Missing base URL for the provider." }, { status: 400 });
  }
  if (!config.model) {
    return Response.json({ error: "Missing model name." }, { status: 400 });
  }

  const url = `${config.baseUrl.replace(/\/+$/, "")}/chat/completions`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        max_tokens: 8,
        messages: [{ role: "user", content: "ping" }],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return Response.json(
        {
          ok: false,
          error: `Provider returned ${res.status}. ${text.slice(0, 300)}`,
          hint: "If the format looks non-OpenAI, check the provider docs for the request schema.",
        },
        { status: 200 }
      );
    }

    const data = (await res.json()) as { choices?: unknown[] };
    return Response.json({
      ok: true,
      checked: `${config.baseUrl.replace(/\/+$/, "")}/chat/completions`,
      model: config.model,
      choices: Array.isArray(data.choices) ? data.choices.length : 0,
    });
  } catch (err) {
    const message =
      err instanceof Error && err.name === "AbortError"
        ? "Connection timed out."
        : err instanceof Error
          ? err.message
          : "Unknown error.";
    return Response.json({ ok: false, error: message }, { status: 200 });
  } finally {
    clearTimeout(timeout);
  }
}
