"use client";

import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Button, Card, CopyButton, EmptyState, Eyebrow, Rule, Tag } from "@/components/ui";
import { removeRecord } from "@/lib/storage";
import { useHistory } from "@/hooks/useHistory";
import { labelsString } from "@/lib/html";

const SESSION_STARTED_AT = Date.now();

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function DashboardPage() {
  const records = useHistory();

  const thisWeek = records.filter((r) => SESSION_STARTED_AT - r.createdAt < 7 * 86400000).length;
  const specCount = records.filter((r) => r.contentType === "spec-sheet").length;
  const prCount = records.filter((r) => r.contentType === "press-release").length;

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Newsroom dashboard</Eyebrow>
          <h2 className="mt-1 font-display text-3xl font-black text-ink">The front page</h2>
        </div>
        <Link href="/new">
          <Button variant="signal" size="lg">
            + New story
          </Button>
        </Link>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card className="text-center">
          <p className="font-display text-4xl font-black text-ink">{records.length}</p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-ink-faint">Stories filed</p>
        </Card>
        <Card className="text-center">
          <p className="font-display text-4xl font-black text-ink">{thisWeek}</p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-ink-faint">This week</p>
        </Card>
        <Card className="text-center">
          <p className="font-display text-4xl font-black text-ink">
            {prCount}/{specCount}
          </p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-ink-faint">Press · Spec</p>
        </Card>
      </div>

      <Rule className="mb-6" />

      {records.length === 0 ? (
        <EmptyState
          title="No stories on the front page yet"
          body="Convert your first press release or motorcycle spec sheet into a Blogspot-ready news article."
          action={
            <Link href="/new">
              <Button variant="signal">Start your first story</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {records.map((r) => (
            <Card key={r.id} hover className="flex flex-col">
              <div className="mb-2 flex items-center justify-between gap-2">
                <Tag tone={r.contentType === "spec-sheet" ? "olive" : "signal"}>
                  {r.contentType === "spec-sheet" ? "Spec report" : "Press release"}
                </Tag>
                <span className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                  {timeAgo(r.createdAt)}
                </span>
              </div>
              <h3 className="font-display text-xl font-bold leading-snug text-ink">{r.headline || r.seoTitle}</h3>
              <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{r.metaDescription || r.dek}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {r.labels.slice(0, 3).map((l) => (
                  <span key={l} className="border border-ink bg-paper-deep px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-ink">
                    {l}
                  </span>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-2 border-t-2 border-ink pt-3">
                <Link href={`/article/${r.id}`}>
                  <Button size="sm" variant="ink">
                    Open
                  </Button>
                </Link>
                <CopyButton text={r.html} label="Copy HTML" />
                <button
                  type="button"
                  onClick={() => removeRecord(r.id)}
                  className="ml-auto font-mono text-[10px] uppercase tracking-wider text-signal underline underline-offset-4 hover:text-signal-deep"
                >
                  Discard
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <div className="mt-8">
        <Eyebrow className="mb-2">Mass copy</Eyebrow>
        <p className="text-xs text-ink-faint">
          Select stories and copy their Blogspot labels for bulk import — or use the per-story copy buttons above.
        </p>
        {records.length > 1 ? (
          <div className="mt-2">
            <CopyButton
              text={records
                .map((r) => `${r.seoTitle}\nLabels: ${labelsString(r.labels)}\n${r.html}`)
                .join("\n\n=====\n\n")}
              label="Copy all stories"
            />
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
