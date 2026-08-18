import type { AppSettings, ArticleRecord, LLMConfig } from "./types";

const HISTORY_KEY = "ledgerline_history";
const SETTINGS_KEY = "ledgerline_settings";

export const DEFAULT_SETTINGS: AppSettings = {
  llm: {
    provider: "openai",
    apiKey: "",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
  },
  defaultLabels: "press release, product news",
  publisher: "",
  byline: "",
  tone: "authoritative",
  extraInstructions: "",
  includeImagePlaceholders: true,
  includeSpecTable: true,
};

export function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function loadSettings(): AppSettings {
  if (!isBrowser()) return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      llm: { ...DEFAULT_SETTINGS.llm, ...(parsed.llm ?? {}) },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

let historyCache: ArticleRecord[] | null = null;
const historyListeners = new Set<() => void>();

function readHistory(): ArticleRecord[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ArticleRecord[];
    if (!Array.isArray(parsed)) return [];
    return parsed.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

function emitHistoryChange(): void {
  historyListeners.forEach((l) => l());
}

export function loadHistory(): ArticleRecord[] {
  if (!isBrowser()) return [];
  if (historyCache === null) historyCache = readHistory();
  return historyCache;
}

export function saveHistory(records: ArticleRecord[]): void {
  if (!isBrowser()) return;
  historyCache = records;
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(records));
  emitHistoryChange();
}

export function subscribeHistory(onChange: () => void): () => void {
  historyListeners.add(onChange);
  if (isBrowser()) {
    const onStorage = (e: StorageEvent) => {
      if (e.key === HISTORY_KEY || e.key === null) {
        historyCache = null;
        onChange();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      historyListeners.delete(onChange);
      window.removeEventListener("storage", onStorage);
    };
  }
  return () => {
    historyListeners.delete(onChange);
  };
}

export function upsertRecord(record: ArticleRecord): ArticleRecord[] {
  const history = loadHistory();
  const idx = history.findIndex((r) => r.id === record.id);
  if (idx >= 0) history[idx] = record;
  else history.unshift(record);
  saveHistory(history);
  return history;
}

export function removeRecord(id: string): ArticleRecord[] {
  const history = loadHistory().filter((r) => r.id !== id);
  saveHistory(history);
  return history;
}

export function getRecord(id: string): ArticleRecord | undefined {
  return loadHistory().find((r) => r.id === id);
}

export function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function providerConfig(llm: LLMConfig): LLMConfig {
  const map: Record<string, { baseUrl: string; model: string }> = {
    openai: { baseUrl: "https://api.openai.com/v1", model: "gpt-4o-mini" },
    deepseek: { baseUrl: "https://api.deepseek.com/v1", model: "deepseek-chat" },
    openrouter: { baseUrl: "https://openrouter.ai/api/v1", model: "openai/gpt-4o-mini" },
    anthropic: { baseUrl: "https://api.anthropic.com/v1", model: "claude-3-5-haiku-latest" },
  };
  const preset = map[llm.provider];
  return {
    ...llm,
    baseUrl: llm.baseUrl || preset?.baseUrl || "",
    model: llm.model || preset?.model || "",
  };
}
