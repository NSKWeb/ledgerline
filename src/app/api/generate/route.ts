import type { NextRequest } from "next/server";
import type { GenerateRequest } from "@/lib/llm";
import { generateWithLLM } from "@/lib/llm";
import { generateFromTemplate } from "@/lib/templateGeneration";
import { providerConfig } from "@/lib/storage";
import { mergeServerConfig } from "@/lib/serverConfig";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  let body: GenerateRequest;
  try {
    body = (await request.json()) as GenerateRequest;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const config = mergeServerConfig(providerConfig(body.config));
  const apiKey = config.apiKey.trim();

  if (!apiKey) {
    const draft = generateFromTemplate(body.options, body.overrides);
    return Response.json({ draft, mode: "template" });
  }

  if (!config.baseUrl || !config.model) {
    return Response.json(
      { error: "Missing base URL or model for the selected provider." },
      { status: 400 }
    );
  }

  try {
    const draft = await generateWithLLM({ config, options: body.options, overrides: body.overrides });
    return Response.json({ draft, mode: "ai" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown LLM error.";
    const fallback = generateFromTemplate(body.options, body.overrides);
    return Response.json({ draft: fallback, mode: "template", error: message }, { status: 200 });
  }
}
