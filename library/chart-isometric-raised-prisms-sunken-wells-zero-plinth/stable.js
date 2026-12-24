import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireChoice,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { BETTER_DIRECTIONS, SignedPrismsBody, layoutSignedPrisms } from "./chart-isometric-raised-prisms-sunken-wells-zero-plinth.jsx";

export const id = "chart-isometric-raised-prisms-sunken-wells-zero-plinth";
const LIMITS = Object.freeze({ bars: { min: 3, max: 10 }, label: 16, prefix: 3, suffix: 12 });

export const systemInstruction = `Show three to ten supplied signed amounts of one measure as projected square prisms in one row on a thick plinth whose top is exactly zero: a positive amount rises above the plinth by an exact height and a negative amount is a well cut into the plinth to an exact depth on the same scale; every cell has the same footprint. Suits budget variance by department, monthly net cash flow, year-over-year change by region or profit and loss by product. Keep the supplied order and values exactly; never sort without an explicit request, invent values, round amounts or mix incomparable quantities. Give bars with distinct labels of 1–${LIMITS.label} characters and finite signed numeric values; zero is a valid unchanged value. Optional better is the supplied favorable direction, higher or lower: give it only when the request says which direction is good, such as higher for profit or lower for spending over budget; favorable and unfavorable amounts are then colored apart, otherwise every amount shares one color. Never infer it from the measure's name. Optional prefix of 1–${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1–${LIMITS.suffix} characters is the supplied common unit or magnitude; omit unknown units. Never invent numbers, percentages, amounts or dates. ${presentationInstruction("that names the signed measure")}`;

const barProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", description: "The supplied signed amount: above zero rises, below zero sinks." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    better: { type: "string", enum: BETTER_DIRECTIONS },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    bars: {
      type: "array",
      minItems: LIMITS.bars.min,
      maxItems: LIMITS.bars.max,
      items: { type: "object", additionalProperties: false, properties: barProperties, required: ["label", "value"] },
    },
  },
  required: ["bars"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const bars = requireList(value.bars, "bars", { ...LIMITS.bars, noun: "cells" }).map((bar, index) => {
    const field = `bars[${index}]`;
    requireObject(bar, field);
    requireKnownFields(bar, field, barProperties);
    return { label: requiredText(bar.label, `${field}.label`, { max: LIMITS.label }), value: requiredNumber(bar.value, `${field}.value`) };
  });
  requireDistinctText(bars.map((bar) => bar.label), "bar labels");
  const better = value.better === undefined ? undefined : requireChoice(value.better, "better", BETTER_DIRECTIONS);
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    ...(better !== undefined && { better }),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
    bars,
  };
}

export function render({ title, subtext, better, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSignedPrisms(chart, measureText, options, localize);
  return { body: React.createElement(SignedPrismsBody, { layout, better, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
