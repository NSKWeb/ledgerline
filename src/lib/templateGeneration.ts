import type { ArticleDraft, ArticleSection, ExtractedFact, GenerateOptions } from "./types";
import { slugify, formatDate } from "./extract";

function factValue(facts: ExtractedFact[], key: string): string {
  return facts.find((f) => f.key === key)?.value ?? "";
}

function sentences(text: string, max = 3): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20)
    .slice(0, max);
}

export function generateFromTemplate(
  options: GenerateOptions,
  overrides: { publisher?: string; byline?: string; includeSpecTable?: boolean } = {}
): Omit<ArticleDraft, "html"> {
  const { facts, quotes, sourceTitle, contentType } = options;

  const make = factValue(facts, "make");
  const model = factValue(facts, "model");
  const year = factValue(facts, "year");
  const subject = [year, make, model].filter(Boolean).join(" ") || sourceTitle || "the subject";
  const company = factValue(facts, "company") || make || "";
  const product = factValue(facts, "product") || model || sourceTitle;

  const engineCc = factValue(facts, "engine_cc");
  const engineType = factValue(facts, "engine_type");
  const power = factValue(facts, "power");
  const torque = factValue(facts, "torque");
  const weight = factValue(facts, "weight");
  const price = factValue(facts, "price");
  const topSpeed = factValue(facts, "top_speed");
  const seatHeight = factValue(facts, "seat_height");
  const fuelCap = factValue(facts, "fuel_capacity");
  const brakes = factValue(facts, "brakes");
  const suspension = factValue(facts, "suspension");
  const transmission = factValue(facts, "transmission");

  const sections: ArticleSection[] = [];

  const leadParas: string[] = [];
  if (contentType === "spec-sheet") {
    leadParas.push(
      `${subject} arrives as a fully-fledged machine, with ${
        engineCc ? `a ${engineCc} ` : "a "
      }${engineType || "engine"} delivering ${power || "class-competitive power"} and ${torque || "strong mid-range torque"}. For riders weighing up the numbers, the full specification below tells the story at a glance.`
    );
  } else {
    const leadSrc = sentences(options.rawText, 2);
    leadParas.push(
      leadSrc[0] ??
        `${company ? company + " " : ""}has announced ${product}, marking the latest move in an increasingly busy segment.`
    );
    if (leadSrc[1]) leadParas.push(leadSrc[1]);
  }
  if (leadParas.length) sections.push({ heading: "", paragraphs: leadParas });

  if (contentType === "spec-sheet") {
    const powertrain: string[] = [];
    powertrain.push(
      `Under the tank sits ${engineCc ? `a ${engineCc} ` : "the "}${engineType || "engine"}, tuned to deliver ${power || "its headline power figure"}${
        torque ? ` with ${torque} of torque` : ""
      }.${transmission ? ` Drive goes through a ${transmission}.` : ""}`
    );
    if (topSpeed) powertrain.push(`Top speed is pegged at ${topSpeed}, in line with the class benchmark.`);
    if (fuelCap) powertrain.push(`The ${fuelCap} fuel tank points toward respectable touring range between stops.`);
    sections.push({ heading: "Powertrain", paragraphs: powertrain });

    const chassis: string[] = [];
    chassis.push(
      `Chassis duty is handled by ${suspension || "a contemporary suspension package"}. ${weight ? `Kerbside, the machine weighs in at ${weight}.` : "Weight figures are as published by the manufacturer."}${
        seatHeight ? ` A ${seatHeight} seat height keeps the ergonomics approachable for a broad range of riders.` : ""
      }`
    );
    sections.push({ heading: "Chassis & handling", paragraphs: chassis });

    const brakeParas: string[] = [
      `Stopping power comes from ${brakes || "the standard braking package"}, sized to haul the machine down from speed with confidence.`,
    ];
    sections.push({ heading: "Brakes & safety", paragraphs: brakeParas });

    sections.push({
      heading: "Features & equipment",
      paragraphs: [
        `Beyond the headline numbers, ${subject} carries the electronics and equipment riders now expect, making it a well-rounded proposition in its segment.`,
      ],
    });

    const priceParas: string[] = [];
    if (price) {
      priceParas.push(`Pricing is set at ${price}, placing it squarely against its established rivals.`);
    } else {
      priceParas.push(`Pricing and availability are expected to be confirmed closer to market launch.`);
    }
    sections.push({ heading: "Pricing & availability", paragraphs: priceParas });

    sections.push({
      heading: "Verdict",
      paragraphs: [
        `${make || "The manufacturer"} has packed ${subject} with a compelling mix of performance and everyday usability. On paper, it shapes up as a strong contender — and the full specification suggests the promises carry real substance on the road.`,
      ],
    });
  } else {
    sections.push({
      heading: "The announcement",
      paragraphs: [
        `${company ? company : "The company"} made the announcement, with ${product} positioned as the headline of the release. The move arrives as the market continues to respond to renewed product cadence across the segment.`,
      ],
    });

    if (quotes.length) {
      sections.push({
        heading: "What the company says",
        paragraphs: quotes.map((q, i) => `“${q}”${i === 0 && company ? ` — ${company} spokesperson.` : ""}`),
      });
    }

    sections.push({
      heading: "Context",
      paragraphs: [
        `The news lands against a backdrop of shifting demand, and ${company || "the company"} will be watching closely to see how the market responds. Analysts will look to the coming quarters for evidence that the strategy is paying off.`,
      ],
    });

    sections.push({
      heading: `About ${company || "the company"}`,
      paragraphs: [
        `${company ? company + " is" : "The company is"} one of the recognised names in its field, with a portfolio spanning core products and a growing list of new initiatives. Further information is available on its official channels.`,
      ],
    });
  }

  const headline = options.tone === "critical" && !price ? `${subject} — the numbers, weighed` : `${subject} — full report`;
  const seoTitle = [subject, year ? year : "", "review"].filter(Boolean).join(" ").slice(0, 60);
  const dek = sections[0]?.paragraphs[0]?.slice(0, 180) ?? "";
  const labels = [
    make || (contentType === "spec-sheet" ? "motorcycle" : "press release"),
    contentType === "spec-sheet" ? "specs" : "industry news",
    year || "2025",
  ].filter(Boolean);

  return {
    seoTitle,
    metaDescription: dek.slice(0, 160),
    slug: slugify(seoTitle),
    labels: [...new Set(labels)].slice(0, 6),
    headline: headline.slice(0, 90),
    dek,
    byline: overrides.byline ?? "",
    dateline: `${formatDate()}${overrides.publisher ? " · " + overrides.publisher : ""}`,
    sections,
  };
}
