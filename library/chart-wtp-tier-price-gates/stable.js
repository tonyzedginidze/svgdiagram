import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  equalAmountSums,
  optionalText,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredNumber,
  requiredText,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { TierGatesBody, layoutTierGates } from "./chart-wtp-tier-price-gates.jsx";

export const id = "chart-wtp-tier-price-gates";

const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const binProperties = {
  start: { type: "number", description: "Lowest value in the interval, included." },
  end: { type: "number", description: "Upper bound of the interval, excluded; equals the next bin's start." },
  count: { type: "integer", minimum: 0, maximum: Number.MAX_SAFE_INTEGER },
};
const tierProperties = {
  name: text(16),
  price: { type: "number", description: "Tier price in the bins' unit, exactly equal to one bin's start." },
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    label: text(40),
    prefix: text(3),
    suffix: text(12),
    countLabel: text(16),
    uncapturedLabel: text(20),
    bins: {
      type: "array",
      minItems: 5,
      maxItems: 10,
      items: { type: "object", additionalProperties: false, properties: binProperties, required: ["start", "end", "count"] },
    },
    tiers: {
      type: "array",
      minItems: 2,
      maxItems: 4,
      items: { type: "object", additionalProperties: false, properties: tierProperties, required: ["name", "price"] },
    },
  },
  required: ["label", "countLabel", "bins", "tiers"],
};

export const systemInstruction = `Show a supplied willingness-to-pay distribution as touching projected histogram columns along an exact price axis, with two to four pricing tiers standing as gates at their prices. Suitable for good-better-best SaaS plans, membership levels, ticket classes, service packages or product editions. Give label of 1–40 characters naming the price measure, optional prefix of 1–3 and suffix of 1–12 for its supplied common currency or unit, countLabel of 1–16 characters naming who is counted (such as Customers), then five to ten bins in ascending order. Every bin has finite start and end with start less than end, counts the supplied whole number of people whose value is at least start and below end, and adjacent bins share the exact same boundary with all widths exactly equal. Then two to four tiers in ascending price, each with a name of 1–16 characters and a price exactly equal to one bin's start.Each person is assumed to buy the highest tier priced at or below their willingness to pay; the design derives each tier's captured count and count × price revenue. When the lowest price is above the first bin's start, give uncapturedLabel of 1–20 characters naming those below it (such as Priced out); otherwise leave it out. Preserve every bin and count, including zeros. Never rebin, move a price to a boundary, invent counts, prices, units or tiers. ${presentationInstruction("that names the pricing question")}`;

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  accent: { type: "color", label: "Tier shades", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const prefix = optionalUnit(value.prefix, "prefix", { max: 3 });
  const suffix = optionalUnit(value.suffix, "suffix", { max: 12 });
  const sourceBins = requireList(value.bins, "bins", { min: 5, max: 10, noun: "equal price intervals" });
  const bins = sourceBins.map((bin, index) => {
    const field = `bins[${index}]`;
    requireKnownFields(bin, field, binProperties);
    const start = requiredNumber(bin.start, `${field}.start`);
    const end = requiredNumber(bin.end, `${field}.end`);
    if (start >= end) throw new TypeError(`${field} needs finite start less than end`);
    if (index && start !== sourceBins[index - 1].end) {
      throw new TypeError(`${field}.start must exactly equal the previous supplied end`);
    }
    const width = sumAmounts([end, -start]);
    if (!Number.isFinite(width) || width <= 0) throw new TypeError(`${field} needs a positive finite interval width`);
    if (!equalAmountSums([end, -start], [sourceBins[0].end, -sourceBins[0].start])) {
      throw new TypeError(`${field} has a different interval width; preserve the supplied bins without rebinning`);
    }
    return { start, end,
      count: requiredNumber(bin.count, `${field}.count`, { min: 0, max: Number.MAX_SAFE_INTEGER, integer: true }) };
  });
  const sourceTiers = requireList(value.tiers, "tiers", { min: 2, max: 4, noun: "pricing tiers" });
  const tiers = sourceTiers.map((tier, index) => {
    const field = `tiers[${index}]`;
    requireKnownFields(tier, field, tierProperties);
    const price = requiredNumber(tier.price, `${field}.price`);
    if (!bins.some(bin => equalAmountSums([bin.start], [price]))) {
      throw new TypeError(`${field}.price must exactly equal one bin's start, so every bin falls wholly inside one tier`);
    }
    if (index && !(price > sourceTiers[index - 1].price)) {
      throw new TypeError(`${field}.price must be above the previous tier's price; give tiers in ascending price`);
    }
    return { name: requiredText(tier.name, `${field}.name`, { max: 16 }), price };
  });
  requireDistinctText(tiers.map(tier => tier.name), "tiers name");
  const uncaptured = tiers[0].price > bins[0].start;
  const uncapturedLabel = optionalText(value.uncapturedLabel, "uncapturedLabel", { max: 20 });
  if (uncaptured && uncapturedLabel === undefined) {
    throw new TypeError("uncapturedLabel is required when the lowest tier price is above the first bin's start");
  }
  if (!uncaptured && uncapturedLabel !== undefined) {
    throw new TypeError("uncapturedLabel names bins below the lowest tier price; leave it out when the lowest price is the first bin's start");
  }
  return {
    ...presentationText(value),
    label: requiredText(value.label, "label", { max: 40 }),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
    countLabel: requiredText(value.countLabel, "countLabel", { max: 16 }),
    ...(uncapturedLabel !== undefined && { uncapturedLabel }),
    bins,
    tiers,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTierGates(parameters, measureText, options, localize);
  return {
    body: React.createElement(TierGatesBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
