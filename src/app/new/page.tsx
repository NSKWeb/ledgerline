"use client";

import { AppShell } from "@/components/AppShell";
import { Editor } from "@/components/editor/Editor";
import { Eyebrow } from "@/components/ui";

export default function NewStoryPage() {
  return (
    <AppShell>
      <div className="mb-6">
        <Eyebrow>Desk</Eyebrow>
        <h2 className="mt-1 font-display text-3xl font-black text-ink">New story</h2>
        <p className="mt-1 max-w-2xl text-sm text-ink-soft">
          Drop in a press release or motorcycle spec sheet, review the extracted facts, then produce a
          Blogspot-ready news article with a full SEO kit.
        </p>
      </div>
      <Editor />
    </AppShell>
  );
}
