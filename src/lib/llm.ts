import type { ArticleDraft, GenerateOptions, LLMConfig } from "./types";

export interface GenerateRequest {
  config: LLMConfig;
  options: GenerateOptions;
  overrides?: { publisher?: string; byline?: string; includeSpecTable?: boolean };
}

function factLines(facts: GenerateOptions["facts"]): string {
  if (!facts.length) return "None detected.";
  return facts.map((f) => `- ${f.label}: ${f.value}`).join("\n");
}

export function buildPrompt(req: GenerateRequest): string {
  const { options, overrides } = req;
  const { contentType, templateId, tone, extraInstructions, facts, quotes, sourceTitle, rawText } = options;

  const toneGuidance: Record<string, string> = {
    authoritative: "Confident, factual, trade-press register. Precise numbers, no hype.",
    accessible: "Clear and welcoming for a general audience. Short sentences, plain words.",
    enthusiast: "Warm, engaged, detail-loving voice that respects riders and gearheads.",
    critical: "Independent and editorial. Weigh manufacturer claims against market context; note what is not stated.",
  };

  const contentKind =
    contentType === "spec-sheet"
      ? "A motorcycle specification sheet with structured technical data."
      : "A corporate press release / product announcement.";

  const factsBlock =
    contentType === "spec-sheet"
      ? factLines(facts)
      : factLines(facts) + (quotes.length ? `\nQuotes found in source:\n${quotes.map((q) => `- “${q}”`).join("\n")}` : "");

  const sectionOrder =
    templateId === "spec-sheet"
      ? ["lead", "powertrain", "chassis", "brakes", "features", "price", "verdict"]
      : ["lead", "announcement", "quote", "context", "about"];

  return `You are a senior motorcycle-journalist and newsroom editor at an independent publication. You convert raw source material into polished news articles ready for a Blogspot blog.

SOURCE MATERIAL
Source title: "${sourceTitle}"
Content type: ${contentKind}
Raw source text:
---
${rawText.slice(0, 8000)}
---

EXTRACTED FACTS (treat as authoritative; never invent or alter these numbers):
${factsBlock}

TASK
Write a full-fledged news article following this template section order:
${sectionOrder.join(" -> ")}

Tone: ${toneGuidance[tone] ?? toneGuidance.authoritative}
${overrides?.publisher ? `Publication: ${overrides.publisher}.` : ""}
${extraInstructions ? `Additional instructions: ${extraInstructions}` : ""}

RULES
- Ground every claim in the source facts. Do NOT fabricate specifications, prices, dates, or quotes.
- You may add neutral market context, but clearly, do not invent data.
- SEO title: 50-60 characters, keyword-first, no brand-bashing.
- Meta description: 120-160 characters, compelling summary.
- Slug: lowercase-hyphenated, derived from the SEO title.
- Labels: 4-6 Blogspot label keywords (include brand, product type, category, year).
- Sections: for "lead" use heading "" (empty) — it is the intro. Others get short, punchy headings.
- Each section: 2-3 tight paragraphs, journalistic prose, UK-flavored English.
- If quotes were provided and the section "quote" exists, weave the most relevant quote(s) in.
- Article must read like a magazine feature, not a pasted press release.
- byline: ${overrides?.byline ? `"${overrides.byline}"` : `""`} (empty string if none).

Respond with ONLY valid JSON (no markdown fences) matching exactly:
{"seoTitle":"...","metaDescription":"...","slug":"...","labels":["..."],"headline":"...","dek":"...","byline":"...","dateline":"...","sections":[{"heading":"...","paragraphs":["...","..."]}]}`;
}

function extractJson(raw: string): unknown {
  const cleaned = raw.replace(/```json\s*/gi, "").replace(/```\s*$/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("LLM response did not contain a JSON object.");
  }
  return JSON.parse(cleaned.slice(start, end + 1));
}

function asString(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function asArray(v: unknown): string[] {
  return Array.isArray(v) ? v.map((x) => asString(x)).filter(Boolean) : [];
}

function normalizeDraft(parsed: Record<string, unknown>): Omit<ArticleDraft, "html"> {
  const sections = Array.isArray(parsed.sections)
    ? parsed.sections.map((s: unknown) => {
        const sec = (s ?? {}) as Record<string, unknown>;
        return {
          heading: asString(sec.heading),
          paragraphs: asArray(sec.paragraphs).slice(0, 8),
        };
      })
    : [];

  const labels = asArray(parsed.labels).slice(0, 6);
  const seoTitle = asString(parsed.seoTitle) || asString(parsed.headline).slice(0, 60);
  const meta = asString(parsed.metaDescription) || "";
  const headline = asString(parsed.headline) || seoTitle;
  const dek = asString(parsed.dek) || "";

  return {
    seoTitle,
    metaDescription: meta || dek.slice(0, 160),
    slug: asString(parsed.slug) || seoTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""),
    labels,
    headline,
    dek,
    byline: asString(parsed.byline),
    dateline: asString(parsed.dateline),
    sections,
  };
}

export async function generateWithLLM(req: GenerateRequest): Promise<Omit<ArticleDraft, "html">> {
  const { config } = req;
  const url = `${config.baseUrl.replace(/\/+$/, "")}/chat/completions`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90000);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.6,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "You are a precise, professional newsroom editor. You always return valid JSON." },
          { role: "user", content: buildPrompt(req) },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`LLM request failed (${res.status}): ${body.slice(0, 300)}`);
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content ?? "";
    if (!content) throw new Error("LLM returned an empty response.");

    const parsed = extractJson(content) as Record<string, unknown>;
    return normalizeDraft(parsed);
  } finally {
    clearTimeout(timeout);
  }
}
