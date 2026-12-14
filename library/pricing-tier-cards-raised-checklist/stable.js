import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { TierCardsBody, layoutTierCards } from "./pricing-tier-cards-raised-checklist.jsx";

export const id = "pricing-tier-cards-raised-checklist";

export const systemInstruction = `Show pricing tiers: two to four plans of one product or service as cards side by side, each with a price, a short description, and the features it includes.
For each tier give a name up to 24 characters, an optional description up to 80 characters of who it is for, and two to six features up to 44 characters each that it includes, most important first. Every checked feature is included, never a drawback or an excluded feature. Give a price string up to 12 characters (such as $29, Free, or Custom) only when the request gives prices; never invent them, and then give a price for every tier or for none. Give a period up to 20 characters (such as per user / month or billed yearly) only for a tier whose price the request states it for. Give every tier a call to action up to 20 characters (such as Start free trial or Contact sales), or leave it out of every tier.
Set highlight only when the request explicitly recommends a tier: its tier index (0 for the first tier) and a label up to 16 characters such as Recommended. Never infer a recommendation or popularity. Keep the order the request gives, usually cheapest first. Use the facts the request gives and your own knowledge of the product to fill in the features it leaves out, but never invent prices, limits, amounts, percentages, dates, or numbers. ${presentationInstruction("that names the plans")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    tiers: {
      type: "array",
      minItems: 2,
      maxItems: 4,
      items: {
        type: "object",
        properties: {
          name: { type: "string", maxLength: 24 },
          description: { type: "string", maxLength: 80 },
          price: { type: "string", maxLength: 12 },
          period: { type: "string", maxLength: 20 },
          features: { type: "array", minItems: 2, maxItems: 6, items: { type: "string", maxLength: 44 } },
          cta: { type: "string", maxLength: 20 },
        },
        required: ["name", "features"],
      },
    },
    highlight: {
      type: "object",
      properties: { tier: { type: "integer", minimum: 0, maximum: 3 }, label: { type: "string", maxLength: 16 } },
      required: ["tier", "label"],
    },
  },
  required: ["tiers"],
};

export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !name.startsWith("icon"))),
  accent: { type: "color", label: "Accent", optional: true },
};

function validTier(tier, index) {
  const field = `tiers[${index}]`;
  requireObject(tier, field);
  requireList(tier.features, `${field}.features`, { min: 2, max: 6, noun: "features" });
  const description = optionalText(tier.description, `${field}.description`, { max: 80 });
  const price = optionalText(tier.price, `${field}.price`, { max: 12 });
  const period = optionalText(tier.period, `${field}.period`, { max: 20 });
  const cta = optionalText(tier.cta, `${field}.cta`, { max: 20 });
  if (period !== undefined && price === undefined) throw new TypeError(`${field}.period needs a price`);
  return {
    name: requiredText(tier.name, `${field}.name`, { max: 24 }),
    ...(description !== undefined && { description }),
    ...(price !== undefined && { price }),
    ...(period !== undefined && { period }),
    features: tier.features.map((feature, featureIndex) => requiredText(feature, `${field}.features[${featureIndex}]`, { max: 44 })),
    ...(cta !== undefined && { cta }),
  };
}

function validHighlight(highlight, tierCount) {
  if (highlight === undefined) return undefined;
  if (!Number.isInteger(requireObject(highlight, "highlight").tier) || highlight.tier < 0 || highlight.tier >= tierCount) {
    throw new TypeError(`highlight.tier must be a tier index from 0 to ${tierCount - 1}`);
  }
  return { tier: highlight.tier, label: requiredText(highlight.label, "highlight.label", { max: 16 }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.tiers, "tiers", { min: 2, max: 4, noun: "tiers" });
  const tiers = value.tiers.map(validTier);
  if (new Set(tiers.map((tier) => tier.name)).size !== tiers.length) throw new TypeError("Tier names must be distinct");
  requireAllOrNone(tiers, "price", "Give a price for every tier or for none");
  requireAllOrNone(tiers, "cta", "Give a call to action for every tier or for none");
  const highlight = validHighlight(value.highlight, tiers.length);
  return { ...presentationText(value), tiers, ...(highlight && { highlight }) };
}

export function render({ title, subtext, tiers, highlight }, { measureText, options }) {
  const layout = layoutTierCards({ tiers, highlight }, measureText, options);
  return {
    body: React.createElement(TierCardsBody, { highlight, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
