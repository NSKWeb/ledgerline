"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { AppSettings, ArticleDraft, ContentType, ExtractResult, ExtractedFact, InputKind } from "@/lib/types";
import { extractFromText } from "@/lib/extract";
import { TONES, TEMPLATES } from "@/lib/templates";
import { loadSettings, makeId, upsertRecord } from "@/lib/storage";
import { articleFromDraft } from "@/lib/html";
import { Button, Card, Eyebrow, Field, Rule, Spinner, Steps, Tag } from "@/components/ui";
import { OutputView } from "@/components/editor/OutputView";

const STEPS = ["Input", "Extract & review", "Publish-ready"];

function parseFileToText(raw: string, fileName: string): string {
  const lower = fileName.toLowerCase();
  try {
    if (lower.endsWith(".json")) {
      const data = JSON.parse(raw);
      const items = Array.isArray(data) ? data : data.facts ?? data.specs ?? Object.entries(data).map(([k, v]) => ({ [k]: v }));
      return items
        .map((item: Record<string, unknown>) => Object.entries(item).map(([k, v]) => `${k}: ${v}`).join("\n"))
        .join("\n");
    }
    if (lower.endsWith(".csv")) {
      const rows = raw.split(/\r?\n/).filter(Boolean);
      return rows
        .map((row) => {
          const cells = row.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
          return cells.length >= 2 ? `${cells[0]}: ${cells.slice(1).join(", ")}` : cells[0];
        })
        .join("\n");
    }
  } catch {
    return raw;
  }
  return raw;
}

export function Editor() {
  const [settings] = useState<AppSettings>(() => loadSettings());
  const [serverHasKey, setServerHasKey] = useState<boolean | null>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/config")
      .then((r) => r.json())
      .then((data: { hasServerKey?: boolean }) => {
        if (active) setServerHasKey(Boolean(data.hasServerKey));
      })
      .catch(() => {
        if (active) setServerHasKey(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const [contentType, setContentType] = useState<ContentType>("press-release");
  const [inputKind, setInputKind] = useState<InputKind>("paste");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [extracting, setExtracting] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [extractResult, setExtractResult] = useState<ExtractResult | null>(null);

  const [facts, setFacts] = useState<ExtractedFact[]>([]);
  const [quotes, setQuotes] = useState<string[]>([]);
  const [hints, setHints] = useState<string[]>([]);
  const [sourceTitle, setSourceTitle] = useState("");

  const [templateId, setTemplateId] = useState("press-release");
  const [tone, setTone] = useState("authoritative");
  const [extraInstructions, setExtraInstructions] = useState("");

  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState("");
  const [genMode, setGenMode] = useState<"ai" | "template">("ai");
  const [draft, setDraft] = useState<Omit<ArticleDraft, "html"> | null>(null);
  const [saved, setSaved] = useState(false);

  function resetExtraction() {
    setFacts([]);
    setQuotes([]);
    setHints([]);
    setSourceTitle("");
    setExtractResult(null);
    setFetchError("");
    setDraft(null);
    setSaved(false);
  }

  function startExtraction() {
    setExtracting(true);
    setFetchError("");
    setDraft(null);
    setSaved(false);

    if (inputKind === "url") {
      if (!url.trim()) {
        setFetchError("Enter a URL first.");
        setExtracting(false);
        return;
      }
      void (async () => {
        try {
          const res = await fetch("/api/url-fetch", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: url.trim() }),
          });
          const data = (await res.json()) as { text?: string; title?: string; error?: string };
          if (!res.ok || !data.text) {
            setFetchError(data.error ?? "Could not fetch that URL.");
            setExtracting(false);
            return;
          }
          const result = extractFromText(data.text, contentType);
          applyExtraction(result, data.title ?? result.sourceTitle);
          setExtracting(false);
          setStep(1);
        } catch {
          setFetchError("Network error while fetching the URL.");
          setExtracting(false);
        }
      })();
      return;
    }

    const raw = text.trim();
    if (!raw) {
      setFetchError("Paste some content or upload a file first.");
      setExtracting(false);
      return;
    }
    const parsed = fileName ? parseFileToText(raw, fileName) : raw;
    const result = extractFromText(parsed, contentType);
    applyExtraction(result, result.sourceTitle);
    setExtracting(false);
    setStep(1);
  }

  function applyExtraction(result: ExtractResult, title: string) {
    setExtractResult(result);
    setFacts(result.facts);
    setQuotes(result.quotes);
    setHints(result.headlineHints);
    setSourceTitle(title || result.sourceTitle);
  }

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setText(String(reader.result ?? ""));
      setInputKind("file");
    };
    reader.readAsText(file);
  }

  function goGenerate() {
    setGenerating(true);
    setGenError("");
    setDraft(null);
    setSaved(false);

    void (async () => {
      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            config: settings.llm,
            options: {
              contentType,
              templateId,
              tone,
              extraInstructions,
              facts,
              quotes,
              sourceTitle,
              rawText: extractResult?.rawText ?? text,
              labelsHint: settings.defaultLabels.split(",").map((s) => s.trim()).filter(Boolean),
            },
            overrides: {
              publisher: settings.publisher,
              byline: settings.byline,
              includeSpecTable: settings.includeSpecTable,
            },
          }),
        });
        const data = (await res.json()) as {
          draft?: Omit<ArticleDraft, "html">;
          mode?: "ai" | "template";
          error?: string;
        };
        if (!data.draft) {
          setGenError(data.error ?? "Generation failed.");
          setGenerating(false);
          return;
        }
        setDraft(data.draft);
        setGenMode(data.mode ?? "template");
        setGenError(data.error ?? "");
        setGenerating(false);
        setStep(2);
      } catch {
        setGenError("Network error during generation.");
        setGenerating(false);
      }
    })();
  }

  function saveToNewsroom(d: Omit<ArticleDraft, "html">) {
    const record = articleFromDraft(d, {
      id: makeId(),
      createdAt: Date.now(),
      contentType,
      sourceTitle,
    });
    upsertRecord(record);
    setSaved(true);
  }

  function updateFact(idx: number, patch: Partial<ExtractedFact>) {
    setFacts((prev) => prev.map((f, i) => (i === idx ? { ...f, ...patch } : f)));
  }

  return (
    <div className="space-y-6">
      <div>
        <Steps steps={STEPS} current={step} onNavigate={(i) => i < step && setStep(i)} />
        {genError ? (
          <p className="mt-3 border-2 border-signal bg-signal/10 px-3 py-2 font-mono text-xs text-signal-deep">
            {genError}
          </p>
        ) : null}
        {genMode === "template" && draft && !genError ? (
          <p className="mt-3 border-2 border-mustard bg-mustard/15 px-3 py-2 font-mono text-xs text-ink">
            No AI key detected — generated with the built-in template engine. Add a key in Settings for AI polish.
          </p>
        ) : null}
      </div>

      {step === 0 && (
        <div className="space-y-5">
          <Card>
            <Eyebrow className="mb-3">1 · What are you converting?</Eyebrow>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "press-release", label: "Press release", desc: "Announcements, quotes, boilerplate" },
                  { id: "spec-sheet", label: "Motorcycle specs", desc: "Engine, power, weight, price…" },
                ] as const
              ).map((ct) => (
                <button
                  key={ct.id}
                  type="button"
                  onClick={() => {
                    setContentType(ct.id);
                    setTemplateId(ct.id === "spec-sheet" ? "spec-sheet" : "press-release");
                    resetExtraction();
                  }}
                  className={`border-2 border-ink p-4 text-left transition-all ${
                    contentType === ct.id ? "bg-ink text-paper shadow-brut" : "bg-paper-wash hover:bg-paper-deep"
                  }`}
                >
                  <span className="block font-display text-lg font-bold">{ct.label}</span>
                  <span className={`mt-1 block text-xs ${contentType === ct.id ? "text-paper/70" : "text-ink-faint"}`}>
                    {ct.desc}
                  </span>
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <Eyebrow className="mb-3">2 · Source your material</Eyebrow>
            <div className="mb-4 flex flex-wrap gap-2">
              {(
                [
                  { id: "paste", label: "Paste text" },
                  { id: "file", label: "Upload file" },
                  { id: "url", label: "From a URL" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setInputKind(m.id)}
                  className={`border-2 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider ${
                    inputKind === m.id ? "border-ink bg-signal text-paper" : "border-ink bg-paper-wash text-ink hover:bg-paper-deep"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {inputKind === "paste" && (
              <Field label="Paste content" hint="Press release or spec sheet">
                <textarea
                  className="brut-textarea min-h-64"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Paste the press release or specification text here…"
                />
              </Field>
            )}

            {inputKind === "file" && (
              <div className="space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.md,.csv,.json"
                  onChange={handleFile}
                  className="hidden"
                />
                <Button variant="paper" onClick={() => fileInputRef.current?.click()}>
                  {fileName ? `Loaded: ${fileName}` : "Choose .txt / .csv / .json / .md"}
                </Button>
                {text && (
                  <pre className="max-h-56 overflow-auto border-2 border-ink bg-paper-deep p-3 font-mono text-xs leading-relaxed">
                    {text.slice(0, 4000)}
                  </pre>
                )}
              </div>
            )}

            {inputKind === "url" && (
              <Field label="Page URL" hint="Fetched server-side, main text extracted">
                <input
                  className="brut-input"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://…/press-release"
                />
              </Field>
            )}

            {fetchError ? <p className="mt-2 font-mono text-xs text-signal-deep">{fetchError}</p> : null}

            <div className="mt-5">
              <Button variant="ink" size="lg" onClick={startExtraction} disabled={extracting}>
                {extracting ? <Spinner label="Fetching & extracting…" /> : "Extract facts →"}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {step === 1 && extractResult && (
        <div className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <Eyebrow className="mb-3">Extracted facts</Eyebrow>
              <p className="mb-3 text-xs text-ink-faint">Review and correct anything the extractor missed.</p>
              <div className="space-y-2">
                {facts.map((f, i) => (
                  <div key={f.key} className="flex gap-2">
                    <input
                      className="brut-input w-32 shrink-0 text-xs"
                      value={f.label}
                      onChange={(e) => updateFact(i, { label: e.target.value })}
                    />
                    <input
                      className="brut-input text-xs"
                      value={f.value}
                      onChange={(e) => updateFact(i, { value: e.target.value })}
                    />
                    <Button
                      size="sm"
                      variant="paper"
                      aria-label="Remove fact"
                      onClick={() => setFacts((prev) => prev.filter((_, j) => j !== i))}
                    >
                      ×
                    </Button>
                  </div>
                ))}
                {facts.length === 0 ? (
                  <p className="text-sm text-ink-faint">No facts detected — add them manually below.</p>
                ) : null}
                <Button
                  size="sm"
                  variant="paper"
                  onClick={() => setFacts((prev) => [...prev, { key: `custom_${prev.length + 1}`, label: "Fact", value: "" }])}
                >
                  + Add fact
                </Button>
              </div>
            </Card>

            <div className="space-y-5">
              <Card>
                <Eyebrow className="mb-3">Source title</Eyebrow>
                <input
                  className="brut-input"
                  value={sourceTitle}
                  onChange={(e) => setSourceTitle(e.target.value)}
                />
                <div className="mt-3">
                  <Eyebrow className="mb-2">Headline hints</Eyebrow>
                  <div className="space-y-2">
                    {hints.map((h, i) => (
                      <div key={i} className="flex gap-2">
                        <input className="brut-input text-xs" value={h} onChange={(e) => setHints((prev) => prev.map((x, j) => (j === i ? e.target.value : x)))} />
                        <Button size="sm" variant="paper" aria-label="Remove hint" onClick={() => setHints((prev) => prev.filter((_, j) => j !== i))}>
                          ×
                        </Button>
                      </div>
                    ))}
                    <Button size="sm" variant="paper" onClick={() => setHints((prev) => [...prev, ""])}>
                      + Add hint
                    </Button>
                  </div>
                </div>
              </Card>

              {contentType === "press-release" && (
                <Card>
                  <Eyebrow className="mb-3">Quotes</Eyebrow>
                  <div className="space-y-2">
                    {quotes.map((q, i) => (
                      <div key={i} className="flex gap-2">
                        <textarea className="brut-input min-h-14 text-xs" value={q} onChange={(e) => setQuotes((prev) => prev.map((x, j) => (j === i ? e.target.value : x)))} />
                        <Button size="sm" variant="paper" aria-label="Remove quote" onClick={() => setQuotes((prev) => prev.filter((_, j) => j !== i))}>
                          ×
                        </Button>
                      </div>
                    ))}
                    <Button size="sm" variant="paper" onClick={() => setQuotes((prev) => [...prev, ""])}>
                      + Add quote
                    </Button>
                  </div>
                </Card>
              )}
            </div>
          </div>

          <Card>
            <Eyebrow className="mb-3">3 · Shape the article</Eyebrow>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Template">
                <select className="brut-input" value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
                  {TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Tone">
                <select className="brut-input" value={tone} onChange={(e) => setTone(e.target.value)}>
                  {TONES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="mt-4">
              <Field label="Extra instructions" hint="Optional">
                <textarea
                  className="brut-input min-h-16"
                  value={extraInstructions}
                  onChange={(e) => setExtraInstructions(e.target.value)}
                  placeholder="e.g. Emphasise the price-value story. Address the reliability debate. Max 700 words."
                />
              </Field>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button variant="signal" size="lg" onClick={goGenerate} disabled={generating}>
                {generating ? <Spinner label="Writing the story…" /> : "Generate article →"}
              </Button>
              <Tag tone={settings.llm.apiKey || serverHasKey ? "olive" : "paper"}>
                {settings.llm.apiKey ? "AI polish on" : serverHasKey ? "Shared AI key active" : "Template engine"}
              </Tag>
              {!settings.llm.apiKey && !serverHasKey ? (
                <Link href="/settings" className="font-mono text-xs uppercase tracking-wider text-signal underline underline-offset-4">
                  Add your LLM key →
                </Link>
              ) : null}
            </div>
          </Card>

          <details className="brut-card p-4">
            <summary className="cursor-pointer font-mono text-xs font-bold uppercase tracking-wider text-ink">
              Raw source ({extractResult.rawText.length} chars)
            </summary>
            <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-ink-soft">
              {extractResult.rawText}
            </pre>
          </details>
        </div>
      )}

      {step === 2 && draft && (
        <OutputView
          draft={draft}
          contentType={contentType}
          facts={facts}
          settings={settings}
          onSave={saveToNewsroom}
          onRestart={() => {
            setStep(0);
            resetExtraction();
            setText("");
            setUrl("");
            setFileName("");
            setInputKind("paste");
          }}
          saved={saved}
        />
      )}

      <Rule className="mt-4" />
      <div className="flex items-center justify-between text-xs text-ink-faint">
        <span>Facts are kept in your browser — nothing is stored server-side.</span>
        <button
          type="button"
          className="font-mono uppercase tracking-wider text-ink underline underline-offset-4 hover:text-signal"
          onClick={() => {
            setStep(0);
            resetExtraction();
            setText("");
            setUrl("");
            setFileName("");
          }}
        >
          Start over
        </button>
      </div>
    </div>
  );
}
