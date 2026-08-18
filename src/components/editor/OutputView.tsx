"use client";

import { useMemo, useState } from "react";
import type { AppSettings, ArticleDraft, ContentType, ExtractedFact } from "@/lib/types";
import { labelsString, buildArticleHtml } from "@/lib/html";
import { slugify } from "@/lib/extract";
import { Button, Card, CopyButton, Eyebrow, Field, Rule, Tag } from "@/components/ui";

export interface OutputEditable {
  seoTitle: string;
  metaDescription: string;
  slug: string;
  labels: string[];
}

function FactChip({ label, value }: { label: string; value: string }) {
  return (
    <span className="inline-flex items-baseline gap-1.5 border-2 border-ink bg-paper-deep px-2 py-0.5 font-mono text-[11px]">
      <span className="font-bold uppercase tracking-wider text-signal">{label}</span>
      <span className="text-ink">{value}</span>
    </span>
  );
}

export function OutputView({
  draft,
  contentType,
  facts,
  settings,
  onSave,
  onRestart,
  saved,
}: {
  draft: Omit<ArticleDraft, "html">;
  contentType: ContentType;
  facts: ExtractedFact[];
  settings: AppSettings;
  onSave: (draft: Omit<ArticleDraft, "html">) => void;
  onRestart: () => void;
  saved: boolean;
}) {
  const [editable, setEditable] = useState<OutputEditable>(() => ({
    seoTitle: draft.seoTitle,
    metaDescription: draft.metaDescription,
    slug: draft.slug,
    labels: draft.labels,
  }));
  const [showSpecTable, setShowSpecTable] = useState(settings.includeSpecTable);
  const [showImages, setShowImages] = useState(settings.includeImagePlaceholders);

  const liveDraft = useMemo<Omit<ArticleDraft, "html">>(() => {
    return { ...draft, ...editable };
  }, [draft, editable]);

  const html = useMemo(
    () =>
      buildArticleHtml(liveDraft, {
        contentType,
        facts,
        includeImagePlaceholders: showImages,
        includeSpecTable: showSpecTable,
      }),
    [liveDraft, contentType, facts, showImages, showSpecTable]
  );

  function setLabelAt(idx: number, value: string) {
    const next = [...editable.labels];
    if (value) next[idx] = value;
    else next.splice(idx, 1);
    setEditable({ ...editable, labels: next });
  }

  const blogspotHtml = useMemo(
    () => `<div>
${html}
</div>`,
    [html]
  );

  const wordCount = useMemo(() => {
    const text = html.replace(/<[^>]+>/g, " ").replace(/<!--[\s\S]*?-->/g, " ");
    return text.split(/\s+/).filter(Boolean).length;
  }, [html]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <Eyebrow>Article preview</Eyebrow>
          <span className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">{wordCount} words</span>
        </div>
        <div className="border-2 border-ink bg-paper-wash p-6 shadow-brut sm:p-8">
          <article
            className="space-y-4 [&_h2]:font-display [&_h2]:text-3xl [&_h2]:font-black [&_h2]:leading-tight [&_h3]:font-display [&_h3]:mt-6 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-ink [&_p]:text-[15px] [&_p]:leading-relaxed [&_p]:text-ink-soft [&_p:first-of-type]:text-ink"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>

        <div className="mt-6 space-y-2">
          <Eyebrow>Key facts anchored</Eyebrow>
          <div className="flex flex-wrap gap-2">
            {facts.length ? facts.map((f) => <FactChip key={f.key} label={f.label} value={f.value} />) : <span className="text-sm text-ink-faint">None detected.</span>}
          </div>
        </div>
      </div>

      <aside className="space-y-4">
        <Card>
          <Eyebrow className="mb-3">Save to newsroom</Eyebrow>
          <div className="flex flex-col gap-2">
            <Button variant="signal" onClick={() => onSave(liveDraft)} disabled={saved}>
              {saved ? "Saved to newsroom" : "Save to newsroom"}
            </Button>
            <Button variant="paper" onClick={onRestart}>
              Start a new story
            </Button>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-ink-faint">
            Saved articles live in your browser storage and appear on the Newsroom dashboard.
          </p>
        </Card>

        <Card>
          <Eyebrow className="mb-3">Blogspot HTML</Eyebrow>
          <div className="flex flex-col gap-2">
            <CopyButton text={blogspotHtml} label="Copy full HTML" className="w-full" />
            <CopyButton text={labelsString(editable.labels)} label="Copy labels" className="w-full" />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-ink-faint">
            Paste the HTML into Blogspot’s <em>HTML view</em> when writing a post.
          </p>
        </Card>

        <Card>
          <Eyebrow className="mb-3">Render options</Eyebrow>
          <div className="space-y-2">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={showSpecTable}
                onChange={(e) => setShowSpecTable(e.target.checked)}
                className="h-4 w-4 accent-[var(--color-signal)]"
                disabled={contentType !== "spec-sheet"}
              />
              Include spec table
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={showImages}
                onChange={(e) => setShowImages(e.target.checked)}
                className="h-4 w-4 accent-[var(--color-signal)]"
              />
              Image placeholders
            </label>
          </div>
        </Card>

        <Card>
          <Eyebrow className="mb-3">SEO kit</Eyebrow>
          <div className="space-y-3">
            <Field label="SEO title">
              <div className="flex gap-2">
                <input
                  className="brut-input"
                  value={editable.seoTitle}
                  onChange={(e) => setEditable({ ...editable, seoTitle: e.target.value })}
                />
                <CopyButton text={editable.seoTitle} label="Copy" />
              </div>
            </Field>
            <Field label="Meta description" hint={`${editable.metaDescription.length}/160`}>
              <div className="flex gap-2">
                <textarea
                  className="brut-input min-h-16 resize-none"
                  value={editable.metaDescription}
                  onChange={(e) => setEditable({ ...editable, metaDescription: e.target.value })}
                />
                <CopyButton text={editable.metaDescription} label="Copy" />
              </div>
            </Field>
            <Field label="Slug">
              <div className="flex gap-2">
                <input
                  className="brut-input"
                  value={editable.slug}
                  onChange={(e) => setEditable({ ...editable, slug: slugify(e.target.value) })}
                />
                <CopyButton text={editable.slug} label="Copy" />
              </div>
            </Field>
            <Field label="Labels" hint="Blogspot labels">
              <div className="flex flex-wrap items-center gap-2">
                {editable.labels.map((label, i) => (
                  <input
                    key={i}
                    className="brut-input max-w-32 px-2 py-1 text-xs"
                    value={label}
                    onChange={(e) => setLabelAt(i, e.target.value)}
                  />
                ))}
                <Button
                  size="sm"
                  variant="paper"
                  onClick={() => setEditable({ ...editable, labels: [...editable.labels, ""] })}
                >
                  +
                </Button>
              </div>
            </Field>
          </div>
        </Card>

        <Card>
          <Eyebrow className="mb-2">Download</Eyebrow>
          <Button
            variant="paper"
            className="w-full"
            onClick={() => {
              const blob = new Blob([blogspotHtml], { type: "text/html;charset=utf-8" });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(blob);
              a.download = `${editable.slug || "article"}.html`;
              a.click();
              URL.revokeObjectURL(a.href);
            }}
          >
            Download .html
          </Button>
          <div className="mt-3 flex flex-wrap gap-2">
            <Tag tone="signal">{contentType === "spec-sheet" ? "Spec report" : "Press release"}</Tag>
            {editable.labels.slice(0, 3).map((l) => (
              <Tag key={l}>{l}</Tag>
            ))}
          </div>
          <Rule className="mt-4" />
        </Card>
      </aside>
    </div>
  );
}
