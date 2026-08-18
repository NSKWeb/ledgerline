import type { ToneOption } from "./types";

export const TONES: ToneOption[] = [
  {
    id: "authoritative",
    label: "Authoritative",
    description: "Confident, fact-led, trade-press register.",
  },
  {
    id: "accessible",
    label: "Accessible / mainstream",
    description: "Clear and welcoming for a general audience.",
  },
  {
    id: "enthusiast",
    label: "Enthusiast",
    description: "Warm, engaged, detail-loving — moto-community voice.",
  },
  {
    id: "critical",
    label: "Critical / editorial",
    description: "Independent angle, weighs claims against context.",
  },
];

export const LLM_PROVIDERS = [
  {
    id: "openai",
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
    keyHint: "sk-…",
  },
  {
    id: "deepseek",
    label: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    model: "deepseek-chat",
    keyHint: "sk-…",
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    model: "openai/gpt-4o-mini",
    keyHint: "sk-or-…",
  },
  {
    id: "anthropic",
    label: "Anthropic (OpenAI-compatible)",
    baseUrl: "https://api.anthropic.com/v1",
    model: "claude-3-5-haiku-latest",
    keyHint: "sk-ant-…",
  },
  {
    id: "nara",
    label: "Nara Router",
    baseUrl: "",
    model: "",
    keyHint: "from your Nara Router dashboard",
  },
  {
    id: "custom",
    label: "Custom (any OpenAI-compatible)",
    baseUrl: "",
    model: "",
    keyHint: "your key",
  },
];

export interface SpecField {
  key: string;
  label: string;
  unit?: string;
  aliases: string[];
  hint: string;
}

export const MOTORCYCLE_SPEC_FIELDS: SpecField[] = [
  { key: "make", label: "Make", aliases: ["brand", "marque", "manufacturer", "maker"], hint: "e.g. Yamaha" },
  { key: "model", label: "Model", aliases: ["name", "badge", "machine"], hint: "e.g. MT-09 SP" },
  { key: "year", label: "Model year", aliases: ["model year", "my", "year"], hint: "e.g. 2025" },
  { key: "engine_cc", label: "Engine displacement", unit: "cc", aliases: ["displacement", "engine size"], hint: "e.g. 890 cc" },
  { key: "engine_type", label: "Engine type", aliases: ["engine", "motor", "powerplant", "layout"], hint: "e.g. 3-cylinder, DOHC, liquid-cooled" },
  { key: "power", label: "Power", unit: "hp", aliases: ["horsepower", "max power", "peak power", "power", "hp", "bhp"], hint: "e.g. 119 hp" },
  { key: "torque", label: "Torque", unit: "Nm", aliases: ["max torque", "peak torque", "torque"], hint: "e.g. 93 Nm" },
  { key: "weight", label: "Weight", unit: "kg", aliases: ["kerb weight", "curb weight", "wet weight", "dry weight", "weight"], hint: "e.g. 193 kg wet" },
  { key: "seat_height", label: "Seat height", unit: "mm", aliases: ["seat height", "saddle height"], hint: "e.g. 825 mm" },
  { key: "fuel_capacity", label: "Fuel capacity", unit: "L", aliases: ["fuel capacity", "fuel tank", "tank", "fuel"], hint: "e.g. 14 L" },
  { key: "top_speed", label: "Top speed", unit: "km/h", aliases: ["top speed", "max speed"], hint: "e.g. 230 km/h" },
  { key: "brakes", label: "Brakes", aliases: ["braking", "brake system"], hint: "e.g. Dual 298 mm discs, radial calipers" },
  { key: "suspension", label: "Suspension", aliases: ["fork", "shock", "suspension"], hint: "e.g. 41 mm inverted fork, rear monoshock" },
  { key: "transmission", label: "Transmission", aliases: ["gearbox", "gears", "transmission"], hint: "e.g. 6-speed, quick-shifter" },
  { key: "price", label: "Price", aliases: ["msrp", "price", "cost", "rrp"], hint: "e.g. $10,999 / £10,490" },
  { key: "fuel_economy", label: "Fuel economy", aliases: ["consumption", "economy", "mpg", "l/100km"], hint: "e.g. 5.0 L/100 km" },
  { key: "emissions", label: "Emissions / Euro class", aliases: ["euro", "emissions", "co2"], hint: "e.g. Euro 5+" },
];

export interface SectionTemplate {
  id: string;
  label: string;
  description: string;
  order: string[];
}

export const PRESS_RELEASE_SECTIONS: SectionTemplate = {
  id: "press-release",
  label: "Press release",
  description: "Lead, announcement, quotes, context, boilerplate.",
  order: ["lead", "announcement", "quote", "context", "about"],
};

export const SPEC_SHEET_SECTIONS: SectionTemplate = {
  id: "spec-sheet",
  label: "Motorcycle spec sheet",
  description: "Intro, powertrain, chassis, brakes, features, price, verdict.",
  order: ["lead", "powertrain", "chassis", "brakes", "features", "price", "verdict"],
};

export const TEMPLATES: SectionTemplate[] = [PRESS_RELEASE_SECTIONS, SPEC_SHEET_SECTIONS];

export function templateForContentType(ct: string): SectionTemplate {
  return ct === "spec-sheet" ? SPEC_SHEET_SECTIONS : PRESS_RELEASE_SECTIONS;
}
