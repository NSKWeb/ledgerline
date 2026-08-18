import type { ArticleDraft, ArticleRecord, ArticleSection, ContentType, ExtractedFact } from "./types";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function paragraphsHtml(paragraphs: string[]): string {
  return paragraphs
    .map((p) => `<p>${esc(p)}</p>`)
    .join("\n");
}

function specTableHtml(facts: ExtractedFact[]): string {
  const rows = facts
    .map(
      (f) =>
        `      <tr><th scope="row">${esc(f.label)}</th><td>${esc(f.value)}</td></tr>`
    )
    .join("\n");
  return `<table class="spec-table" border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;margin:1.5em 0;width:100%">
      <tbody>
${rows}
      </tbody>
    </table>`;
}

export function buildArticleHtml(
  draft: Omit<ArticleDraft, "html">,
  opts: {
    contentType: ContentType;
    facts?: ExtractedFact[];
    includeImagePlaceholders?: boolean;
    includeSpecTable?: boolean;
  }
): string {
  const parts: string[] = [];

  parts.push(`<h2 style="font-size:1.9em;line-height:1.15;margin:0 0 .35em">${esc(draft.headline)}</h2>`);

  if (draft.dek) {
    parts.push(`<p style="font-size:1.15em;line-height:1.5;color:#444">${esc(draft.dek)}</p>`);
  }

  if (draft.byline || draft.dateline) {
    parts.push(
      `<p style="font-family:monospace;font-size:.85em;text-transform:uppercase;letter-spacing:.08em;color:#666;margin:0 0 1.5em">${[
        draft.dateline,
        draft.byline,
      ]
        .filter(Boolean)
        .map((x) => esc(x))
        .join(" · ")}</p>`
    );
  }

  if (opts.contentType === "spec-sheet" && opts.includeSpecTable !== false && opts.facts && opts.facts.length) {
    parts.push(specTableHtml(opts.facts));
  }

  for (const section of draft.sections as ArticleSection[]) {
    if (section.heading) {
      parts.push(`<h3 style="font-size:1.35em;margin:1.5em 0 .5em">${esc(section.heading)}</h3>`);
    }
    if (opts.includeImagePlaceholders !== false && /^[a-z ]+$/.test(section.heading) && section.heading.length < 40) {
      parts.push(`<!-- IMG: ${esc(section.heading)} → add <img> here -->`);
    }
    parts.push(paragraphsHtml(section.paragraphs));
  }

  return parts.join("\n");
}

export function buildArticleDraft(
  record: Omit<ArticleRecord, "html">,
  opts: {
    includeImagePlaceholders?: boolean;
    includeSpecTable?: boolean;
  } = {}
): ArticleRecord {
  const html = buildArticleHtml(record, {
    contentType: record.contentType,
    includeImagePlaceholders: opts.includeImagePlaceholders,
    includeSpecTable: opts.includeSpecTable,
  });
  return { ...record, html };
}

export function labelsString(labels: string[]): string {
  return labels.join(", ");
}

export function articleFromDraft(
  draft: Omit<ArticleDraft, "html">,
  meta: Pick<ArticleRecord, "id" | "createdAt" | "contentType" | "sourceTitle">,
  opts: { includeImagePlaceholders?: boolean; includeSpecTable?: boolean; facts?: ExtractedFact[] } = {}
): ArticleRecord {
  const html = buildArticleHtml(draft, {
    contentType: meta.contentType,
    facts: opts.facts,
    includeImagePlaceholders: opts.includeImagePlaceholders,
    includeSpecTable: opts.includeSpecTable,
  });
  return { ...draft, html, ...meta };
}
