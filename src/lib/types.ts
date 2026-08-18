export type ContentType = "press-release" | "spec-sheet";

export type InputKind = "paste" | "file" | "url";

export interface SourceInput {
  contentType: ContentType;
  kind: InputKind;
  text?: string;
  fileName?: string;
  url?: string;
}

export interface ExtractedFact {
  key: string;
  label: string;
  value: string;
}

export interface ExtractResult {
  contentType: ContentType;
  sourceTitle: string;
  facts: ExtractedFact[];
  quotes: string[];
  headlineHints: string[];
  rawText: string;
  detected: string;
}

export interface ArticleSection {
  heading: string;
  paragraphs: string[];
}

export interface ArticleDraft {
  seoTitle: string;
  metaDescription: string;
  slug: string;
  labels: string[];
  headline: string;
  dek: string;
  byline: string;
  dateline: string;
  sections: ArticleSection[];
  html: string;
}

export interface GenerateOptions {
  contentType: ContentType;
  templateId: string;
  tone: string;
  extraInstructions: string;
  facts: ExtractedFact[];
  quotes: string[];
  sourceTitle: string;
  rawText: string;
  labelsHint?: string[];
}

export interface LLMConfig {
  provider: string;
  apiKey: string;
  baseUrl: string;
  model: string;
}

export interface AppSettings {
  llm: LLMConfig;
  defaultLabels: string;
  publisher: string;
  byline: string;
  tone: string;
  extraInstructions: string;
  includeImagePlaceholders: boolean;
  includeSpecTable: boolean;
}

export interface ArticleRecord extends ArticleDraft {
  id: string;
  createdAt: number;
  contentType: ContentType;
  sourceTitle: string;
}

export interface ToneOption {
  id: string;
  label: string;
  description: string;
}
