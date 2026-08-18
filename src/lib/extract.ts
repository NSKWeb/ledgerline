import type { ContentType, ExtractResult, ExtractedFact } from "./types";
import { MOTORCYCLE_SPEC_FIELDS } from "./templates";

const MOTORCYCLE_MAKES = [
  "Yamaha", "Honda", "Kawasaki", "Suzuki", "BMW", "KTM", "Ducati", "Triumph",
  "Harley-Davidson", "Indian", "Aprilia", "MV Agusta", "Moto Guzzi", "Royal Enfield",
  "CFMoto", "Bajaj", "Hero", "TVS", "QJMotor", "Benelli", "Husqvarna", "GasGas",
  "Norton", "Brough", "Energica", "Zero Motorcycles", "LiveWire", "Vespa", "Piaggio",
  "Cake", "Super Soco", "Moto Morini", "Voge", "Zontes",
];

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function formatDate(input: Date = new Date()): string {
  return input.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function normalizeText(text: string): string {
  return text.replace(/\r\n/g, "\n").replace(/\t/g, " ").trim();
}

function dedupe(values: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of values) {
    const key = v.trim().toLowerCase();
    if (key && !seen.has(key)) {
      seen.add(key);
      out.push(v.trim());
    }
  }
  return out.slice(0, 6);
}

function firstLineTitle(text: string): string {
  const line = text.split("\n").map((l) => l.trim()).find((l) => l.length >= 8);
  return line ? line.slice(0, 160) : "Untitled source";
}

/* ------------------------------------------------------------------ */
/* Press release extraction                                            */
/* ------------------------------------------------------------------ */

const DATELINE_RE = /(?:^|\n)\s*([A-Z][A-Za-z .'-]{2,30})\s*(?:—|–|-|\|)\s*/;

const PRESS_VERB =
  /(?:announced|introduced|launched|unveiled|revealed|debuted|took the wraps off)\b/i;

function detectCompany(text: string): string {
  const direct = text.match(
    /\b([A-Z][A-Za-z0-9&.'-]+(?:\s+[A-Z][A-Za-z0-9&.'-]+){0,3})\s*(?:\([^)]{0,50}\))?\s+(?:today|this week|yesterday|this morning|officially|formally)?\s*(?:has|have|is|will\s+be)?\s*(?:announced|introduced|launched|unveiled|revealed|debuted|took the wraps off)\b/
  );
  if (direct) return direct[1].trim();
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    if (!PRESS_VERB.test(sentence)) continue;
    const lead = sentence.match(/^([A-Z][A-Za-z0-9&.'-]+(?:\s+[A-Z][A-Za-z0-9&.'-]+){0,3})/);
    if (lead) return lead[1].trim();
  }
  return "";
}

function extractPressRelease(text: string): Omit<ExtractResult, "contentType"> {
  const quotes: string[] = [];
  const facts: ExtractedFact[] = [];

  const quoteRe = /[“"]([^”"]{20,500})[”"]/g;
  let qm: RegExpExecArray | null;
  while ((qm = quoteRe.exec(text)) !== null) {
    quotes.push(qm[1].trim());
  }

  const dl = text.match(DATELINE_RE);
  if (dl) {
    facts.push({ key: "dateline", label: "Dateline", value: dl[1].trim() });
  }

  const body = text.replace(DATELINE_RE, "\n").replace(/^\s+/, "");

  const company = detectCompany(body);
  const announcedRe =
    /([A-Z][^.\n]{8,160}?)\s*(?:today|this week|yesterday|officially|formally)?\s*(?:has|have)?\s*(?:announced|introduced|launched|unveiled|revealed|debuted|unveils|launches|introduces|took the wraps off)[^.\n]{0,200}\./i;
  const headlineHints: string[] = [];
  const am = body.match(announcedRe);
  if (am) headlineHints.push(am[0].trim());

  if (headlineHints.length === 0) {
    const first = firstLineTitle(body);
    if (first.length < 200) headlineHints.push(first);
  }

  if (company) {
    facts.push({ key: "company", label: "Company", value: company });
  }

  const productRe =
    /(?:the (?:new |all-new |latest |upcoming )?|its |their )([A-Z][A-Za-z0-9 .'/-]{2,40}?)(?:\s+(?:is|will be|has been|is set|is expected|offers|features|delivers|comes|marks|arrives|hits))\b/i;
  const product = body.match(productRe);
  if (product) {
    facts.push({ key: "product", label: "Product / subject", value: product[1].trim() });
  }

  const keyFigureRe =
    /\$\s?[\d.,]+\s?(?:million|billion|m|bn|k)?\b|\d[\d.,]*\s*(?:percent|%)\b|\d[\d.,]*\s*(?:units?|vehicles?|bikes?|motorcycles?|models?)\b/g;
  const figures = dedupe(text.match(keyFigureRe) ?? []);
  figures.slice(0, 5).forEach((f, i) => {
    facts.push({ key: `figure_${i + 1}`, label: "Key figure", value: f });
  });

  const dateRe =
    /(?:\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4}\b|\b\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}\b)/g;
  const dates = dedupe(text.match(dateRe) ?? []);
  dates.slice(0, 3).forEach((d) => {
    facts.push({ key: `date_${d}`, label: "Date", value: d });
  });

  const subject = product ? product[1].trim() : "";
  if (subject && company) headlineHints.unshift(`${company} ${subject}`);

  const sourceTitle = headlineHints[0] ?? firstLineTitle(text);

  return {
    sourceTitle: sourceTitle.length > 200 ? sourceTitle.slice(0, 200) : sourceTitle,
    facts,
    quotes: dedupe(quotes),
    headlineHints: dedupe(headlineHints),
    rawText: text,
    detected: "Press release / announcement",
  };
}

/* ------------------------------------------------------------------ */
/* Motorcycle spec extraction                                         */
/* ------------------------------------------------------------------ */

interface UnitField {
  key: string;
  label: string;
  units: RegExp;
}

const UNIT_FIELDS: UnitField[] = [
  { key: "engine_cc", label: "Engine displacement", units: /cc|cu\.?\s?in|litre|liter/i },
  { key: "power", label: "Power", units: /\bhp\b|\bbhp\b|\bps\b|\bkw\b|cv/i },
  { key: "torque", label: "Torque", units: /\bnm\b|lb-?ft|kgf-?m|\bkgm\b/i },
  { key: "weight", label: "Weight", units: /\bkg\b|\blbs?\b|pounds/i },
  { key: "seat_height", label: "Seat height", units: /\bmm\b|\bcm\b|\bin\b|inches/i },
  { key: "fuel_capacity", label: "Fuel capacity", units: /\bl\b|litres?|liters?|\bgal\b|gallons/i },
  { key: "top_speed", label: "Top speed", units: /km\/?h|kph|mph/i },
  { key: "fuel_economy", label: "Fuel economy", units: /l\/100\s?km|mpg|km\/l|km\/litre/i },
];

const TEXT_FIELDS = [
  { key: "engine_type", label: "Engine type", aliases: ["engine type", "engine", "motor", "powerplant", "layout"] },
  { key: "brakes", label: "Brakes", aliases: ["braking system", "brake system", "brakes", "braking"] },
  { key: "suspension", label: "Suspension", aliases: ["front suspension", "rear suspension", "suspension", "fork", "shock"] },
  { key: "transmission", label: "Transmission", aliases: ["transmission", "gearbox", "gears", "gear box"] },
  { key: "emissions", label: "Emissions / Euro class", aliases: ["emissions", "euro class", "euro", "co2"] },
];

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function aliasRe(aliases: string[]): string {
  return `(?:${aliases.map(escapeRe).sort((a, b) => b.length - a.length).join("|")})`;
}

function extractSpecSheet(text: string): Omit<ExtractResult, "contentType"> {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const facts: ExtractedFact[] = [];
  const used: Record<string, boolean> = {};
  const claimedLines = new Set<number>();

  function addFact(key: string, label: string, value: string): void {
    if (used[key] || !value) return;
    const clean = value.replace(/^(?:approx\.?|approximately|around|about)\s+/i, "").replace(/\s+\.+$/g, "").trim();
    if (!clean) return;
    used[key] = true;
    facts.push({ key, label, value: clean });
  }

  for (const field of MOTORCYCLE_SPEC_FIELDS) {
    const re = new RegExp(`^${aliasRe(field.aliases)}\\s*[:=\\-–—]?\\s*(.+)$`, "i");
    for (let i = 0; i < lines.length; i++) {
      if (claimedLines.has(i)) continue;
      const m = lines[i].match(re);
      if (m) {
        let value = m[1].trim();
        const unitField = UNIT_FIELDS.find((u) => u.key === field.key);
        if (unitField) {
          const um = value.match(new RegExp(`(\\d[\\d.,]*)\\s*(${unitField.units.source})`, "i"));
          if (um) value = `${um[1]} ${um[2]}`;
        }
        addFact(field.key, field.label, value);
        claimedLines.add(i);
        break;
      }
    }
  }

  for (const field of TEXT_FIELDS) {
    if (used[field.key]) continue;
    const re = new RegExp(`^${aliasRe(field.aliases)}\\s*[:=\\-–—]?\\s*(.+)$`, "i");
    for (let i = 0; i < lines.length; i++) {
      if (claimedLines.has(i)) continue;
      const m = lines[i].match(re);
      if (m) {
        addFact(field.key, field.label, m[1].trim());
        claimedLines.add(i);
        break;
      }
    }
  }

  for (const field of UNIT_FIELDS) {
    if (used[field.key]) continue;
    const re = new RegExp(`(\\d[\\d.,]*)\\s*(${field.units.source})`, "i");
    const m = text.match(re);
    if (m) addFact(field.key, field.label, `${m[1]} ${m[2]}`);
  }

  if (!used.engine_cc) {
    const et = facts.find((f) => f.key === "engine_type")?.value ?? "";
    const m = et.match(/^(\d[\d.,]*)\s*(cc|litres?|liters?)\b/i);
    if (m) addFact("engine_cc", "Engine displacement", `${m[1]} ${m[2]}`);
  }

  const { make, model } = detectMakeModel(text);
  if (make && !used.make) addFact("make", "Make", make);
  if (model && !used.model) {
    const idx = facts.findIndex((f) => f.key === "make");
    facts.splice(idx + 1, 0, { key: "model", label: "Model", value: model });
  }

  if (facts.length === 0) {
    const inlineNumericRe = /(\d[\d.,]*)\s*(cc|hp|bhp|ps|kw|nm|kg|lb-?ft|mm|km\/?h|mph|litres?|liters?|l)\b/gi;
    const found = dedupe(text.match(inlineNumericRe) ?? []);
    found.slice(0, 8).forEach((f, i) => {
      facts.push({ key: `raw_${i + 1}`, label: "Spec", value: f });
    });
  }

  const headlineHints: string[] = [];
  const yearFact = facts.find((f) => f.key === "year");
  const makeFact = facts.find((f) => f.key === "make");
  const modelFact = facts.find((f) => f.key === "model");
  if (makeFact || modelFact) {
    headlineHints.push(
      `${yearFact ? yearFact.value + " " : ""}${[makeFact?.value, modelFact?.value].filter(Boolean).join(" ")} — full technical review`
    );
  }
  if (headlineHints.length === 0) {
    headlineHints.push(firstLineTitle(text));
  }

  const sourceTitle = `${[makeFact?.value, modelFact?.value].filter(Boolean).join(" ")}` || firstLineTitle(text);

  return {
    sourceTitle,
    facts,
    quotes: [],
    headlineHints: dedupe(headlineHints),
    rawText: text,
    detected: "Motorcycle specification sheet",
  };
}

function detectMakeModel(text: string): { make: string; model: string } {
  let make = "";
  let model = "";
  const lower = text.toLowerCase();
  for (const m of MOTORCYCLE_MAKES) {
    if (lower.includes(m.toLowerCase())) {
      make = m;
      break;
    }
  }
  if (make) {
    const re = new RegExp(`\\b${make}\\b[^\\n]{0,80}?(?:([A-Z0-9][A-Za-z0-9 .\\/-]{2,30}))`, "i");
    const mm = text.match(re);
    if (mm) model = mm[1].trim();
  }
  if (!make) {
    const top = text.split("\n").map((l) => l.trim()).find((l) => l.length >= 6) ?? "";
    const mm = top.match(/([A-Z][A-Za-z0-9 .-]{3,40})/);
    if (mm) make = mm[1].trim();
  }
  return { make, model };
}

/* ------------------------------------------------------------------ */

export function extractFromText(text: string, contentType: ContentType): ExtractResult {
  const clean = normalizeText(text);
  const base = contentType === "spec-sheet" ? extractSpecSheet(clean) : extractPressRelease(clean);
  return { ...base, contentType };
}

export function factsToRecord(facts: ExtractedFact[]): Record<string, string> {
  const rec: Record<string, string> = {};
  for (const f of facts) {
    if (!rec[f.key] && f.value) rec[f.key] = f.value;
  }
  return rec;
}

export function recordToFacts(rec: Record<string, string>, labels: Record<string, string>): ExtractedFact[] {
  const facts: ExtractedFact[] = [];
  for (const [key, label] of Object.entries(labels)) {
    if (rec[key]) facts.push({ key, label, value: rec[key] });
  }
  return facts;
}
