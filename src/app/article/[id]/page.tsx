"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Button, Card, CopyButton, Eyebrow, Rule, Tag } from "@/components/ui";
import { useRecord } from "@/hooks/useHistory";
import { labelsString } from "@/lib/html";

export default function ArticlePage() {
  const params = useParams<{ id: string }>();
  const record = useRecord(params.id);

  if (!record) {
    return (
      <AppShell>
        <div className="grid place-items-center py-24 text-center">
          <div>
            <Eyebrow>Missing</Eyebrow>
            <h2 className="mt-2 font-display text-3xl font-black text-ink">Story not found</h2>
            <p className="mt-2 text-sm text-ink-faint">This article may have been discarded from the newsroom.</p>
            <Link href="/" className="mt-6 inline-block">
              <Button variant="signal">Back to dashboard</Button>
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const blogspotHtml = `<div>\n${record.html}\n</div>`;

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Filed story</Eyebrow>
          <h2 className="mt-1 max-w-3xl font-display text-3xl font-black leading-tight text-ink">
            {record.headline || record.seoTitle}
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Tag tone={record.contentType === "spec-sheet" ? "olive" : "signal"}>
              {record.contentType === "spec-sheet" ? "Spec report" : "Press release"}
            </Tag>
            {record.labels.map((l) => (
              <Tag key={l}>{l}</Tag>
            ))}
          </div>
        </div>
        <Link href="/">
          <Button variant="paper">Back to newsroom</Button>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="border-2 border-ink bg-paper-wash p-6 shadow-brut sm:p-8">
          <article
            className="space-y-4 [&_h2]:font-display [&_h2]:text-3xl [&_h2]:font-black [&_h2]:leading-tight [&_h3]:font-display [&_h3]:mt-6 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-ink [&_p]:text-[15px] [&_p]:leading-relaxed [&_p]:text-ink-soft"
            dangerouslySetInnerHTML={{ __html: record.html }}
          />
        </div>

        <aside className="space-y-4">
          <Card>
            <Eyebrow className="mb-3">Republish</Eyebrow>
            <div className="flex flex-col gap-2">
              <CopyButton text={blogspotHtml} label="Copy Blogspot HTML" className="w-full" />
              <CopyButton text={labelsString(record.labels)} label="Copy labels" className="w-full" />
            </div>
          </Card>
          <Card>
            <Eyebrow className="mb-3">SEO kit</Eyebrow>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="font-mono text-[10px] font-bold uppercase tracking-widest text-signal">SEO title</dt>
                <dd className="mt-0.5 text-ink">{record.seoTitle}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] font-bold uppercase tracking-widest text-signal">Meta description</dt>
                <dd className="mt-0.5 text-ink-soft">{record.metaDescription}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] font-bold uppercase tracking-widest text-signal">Slug</dt>
                <dd className="mt-0.5 font-mono text-xs text-ink">{record.slug}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] font-bold uppercase tracking-widest text-signal">Source</dt>
                <dd className="mt-0.5 text-ink-soft">{record.sourceTitle}</dd>
              </div>
            </dl>
            <Rule className="mt-4" />
            <p className="mt-3 text-xs text-ink-faint">Filed {new Date(record.createdAt).toLocaleString()}</p>
          </Card>
        </aside>
      </div>
    </AppShell>
  );
}
