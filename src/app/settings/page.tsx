"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button, Card, Eyebrow, Field, Rule, Tag } from "@/components/ui";
import { loadSettings, saveSettings, providerConfig } from "@/lib/storage";
import { LLM_PROVIDERS, TONES } from "@/lib/templates";
import type { AppSettings } from "@/lib/types";

interface ServerInfo {
  hasServerKey: boolean;
  provider: string | null;
  model: string | null;
}

interface TestResult {
  ok?: boolean;
  error?: string;
  hint?: string;
  checked?: string;
  model?: string;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [saved, setSaved] = useState(false);
  const [serverInfo, setServerInfo] = useState<ServerInfo | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<TestResult | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/config")
      .then((r) => r.json())
      .then((data: ServerInfo) => {
        if (active) setServerInfo(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  function update(patch: Partial<AppSettings>) {
    setSettings((prev) => ({ ...prev, ...patch }));
    setSaved(false);
  }

  function updateLlm(patch: Partial<AppSettings["llm"]>) {
    setSettings((prev) => ({ ...prev, llm: { ...prev.llm, ...patch } }));
    setSaved(false);
  }

  function chooseProvider(id: string) {
    const preset = LLM_PROVIDERS.find((p) => p.id === id);
    setSettings((prev) => ({
      ...prev,
      llm: {
        ...prev.llm,
        provider: id,
        baseUrl: preset?.baseUrl ?? "",
        model: preset?.model ?? "",
      },
    }));
    setSaved(false);
  }

  function handleSave() {
    const full = providerConfig(settings.llm);
    saveSettings({ ...settings, llm: full });
    setSaved(true);
  }

  async function handleTest() {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/test-llm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: providerConfig(settings.llm) }),
      });
      const data = (await res.json()) as TestResult;
      setTestResult(data);
    } catch {
      setTestResult({ ok: false, error: "Network error during the test." });
    } finally {
      setTesting(false);
    }
  }

  const llm = settings.llm;
  const current = LLM_PROVIDERS.find((p) => p.id === llm.provider);

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Composing room</Eyebrow>
          <h2 className="mt-1 font-display text-3xl font-black text-ink">Settings</h2>
        </div>
        <Button variant="signal" onClick={handleSave}>
          {saved ? "Saved" : "Save settings"}
        </Button>
      </div>

      <div className="space-y-6">
        <Card>
          <Eyebrow className="mb-4">AI writing engine</Eyebrow>

          {serverInfo?.hasServerKey ? (
            <div className="mb-4 border-2 border-olive bg-olive/10 px-4 py-3">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-ink">Shared server key active</p>
              <p className="mt-1 text-sm text-ink-soft">
                A shared {serverInfo.provider === "nara" ? "Nara Router" : "LLM"} key is configured on the server
                ({serverInfo.model || "default model"}), so every visitor can generate articles with AI polish with no
                setup. Your personal key below is optional and overrides it.
              </p>
            </div>
          ) : (
            <div className="mb-4 border-2 border-signal bg-signal/10 px-4 py-3">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-signal-deep">No shared server key</p>
              <p className="mt-1 text-sm text-ink-soft">
                No server key is configured. Either add one to the server environment (see <code>.env.example</code>{" "}
                <code>NARA_ROUTER_API_KEY</code>) so all visitors share it, or set a personal key below.
              </p>
            </div>
          )}

          <p className="mb-4 max-w-2xl text-sm text-ink-soft">
            Bring your own key — pick any OpenAI-compatible provider. A personal key is stored only in your browser
            (localStorage) and sent directly to the provider from this app&apos;s server route. Recommended: configure a{" "}
            <strong>shared Nara Router key</strong> server-side so the tool works for everyone who finds it.
          </p>
          <div className="mb-4 flex flex-wrap gap-2">
            {LLM_PROVIDERS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => chooseProvider(p.id)}
                className={`border-2 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider ${
                  llm.provider === p.id ? "border-ink bg-ink text-paper" : "border-ink bg-paper-wash text-ink hover:bg-paper-deep"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="API key" hint={current?.keyHint ? `Format: ${current.keyHint}` : undefined}>
              <input
                type="password"
                className="brut-input"
                value={llm.apiKey}
                onChange={(e) => updateLlm({ apiKey: e.target.value })}
                placeholder="sk-…"
              />
            </Field>
            <Field label="Base URL">
              <input
                className="brut-input"
                value={llm.baseUrl}
                onChange={(e) => updateLlm({ baseUrl: e.target.value })}
                placeholder="https://api.example.com/v1"
              />
            </Field>
            <Field label="Model">
              <input
                className="brut-input"
                value={llm.model}
                onChange={(e) => updateLlm({ model: e.target.value })}
                placeholder="gpt-4o-mini"
              />
            </Field>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Tag tone={llm.apiKey ? "olive" : serverInfo?.hasServerKey ? "olive" : "paper"}>
              {llm.apiKey
                ? "Personal key set"
                : serverInfo?.hasServerKey
                  ? "Using shared server key"
                  : "No key — template mode"}
            </Tag>
          </div>

          <div className="mt-5 border-t-2 border-ink pt-4">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="paper" onClick={handleTest} disabled={testing}>
                {testing ? "Testing connection…" : "Test connection"}
              </Button>
              <span className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">
                Sends a tiny ping to {llm.baseUrl || "your provider"} with your configured key
              </span>
            </div>
            {testResult ? (
              <div
                className={`mt-3 border-2 px-3 py-2 font-mono text-xs ${
                  testResult.ok
                    ? "border-olive bg-olive/10 text-ink"
                    : "border-signal bg-signal/10 text-signal-deep"
                }`}
              >
                {testResult.ok ? (
                  <>
                    Connected. <span className="text-ink-soft">{testResult.checked} · model {testResult.model}</span>
                  </>
                ) : (
                  <>
                    {testResult.error}
                    {testResult.hint ? <span className="block text-ink-soft"> {testResult.hint}</span> : null}
                  </>
                )}
              </div>
            ) : null}
          </div>
        </Card>

        <Card>
          <Eyebrow className="mb-4">Publication defaults</Eyebrow>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Publication / site name" hint="Used in the dateline">
              <input
                className="brut-input"
                value={settings.publisher}
                onChange={(e) => update({ publisher: e.target.value })}
                placeholder="e.g. The Daily Kickstand"
              />
            </Field>
            <Field label="Byline" hint="Writer credit, if any">
              <input
                className="brut-input"
                value={settings.byline}
                onChange={(e) => update({ byline: e.target.value })}
                placeholder="e.g. M. Rider"
              />
            </Field>
            <Field label="Default labels" hint="Comma-separated, used as a base for every story">
              <input
                className="brut-input"
                value={settings.defaultLabels}
                onChange={(e) => update({ defaultLabels: e.target.value })}
              />
            </Field>
            <Field label="Default tone">
              <select
                className="brut-input"
                value={settings.tone}
                onChange={(e) => update({ tone: e.target.value })}
              >
                {TONES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="mt-4 space-y-2">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={settings.includeSpecTable}
                onChange={(e) => update({ includeSpecTable: e.target.checked })}
                className="h-4 w-4 accent-[var(--color-signal)]"
              />
              Include a spec table in motorcycle articles
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={settings.includeImagePlaceholders}
                onChange={(e) => update({ includeImagePlaceholders: e.target.checked })}
                className="h-4 w-4 accent-[var(--color-signal)]"
              />
              Add image placeholders in the HTML
            </label>
          </div>
        </Card>

        <Card>
          <Eyebrow className="mb-3">Storage & privacy</Eyebrow>
          <p className="max-w-2xl text-sm leading-relaxed text-ink-soft">
            Your personal settings, extracted facts, and saved articles live in your browser&apos;s localStorage on this
            device. A personal API key never leaves the server route when used. If a shared server key is configured, it
            stays on the server and is never exposed to visitors. Nothing is uploaded to a server except your source
            content (when you fetch a URL) and the generation request to your chosen LLM provider.
          </p>
        </Card>

        <Rule />
        <p className="text-xs text-ink-faint">
          Ledgerline v1 — single-user, browser-local. Designed so authentication and a shared backend can be added later.
        </p>
      </div>
    </AppShell>
  );
}
