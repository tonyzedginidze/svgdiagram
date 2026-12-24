import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireKnownFields, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { FoldedRibbonsBody, layoutFoldedRibbons } from "./chart-folded-ribbon-columns-floor-labels.jsx";

export const id = "chart-folded-ribbon-columns-floor-labels";
const LIMITS = Object.freeze({ bars: { min: 3, max: 5 }, label: 18, prefix: 3, suffix: 12 });

export const systemInstruction = `Show three to five supplied nonnegative amounts of one measure as folded ribbon columns: each category is one solid ribbon that stands as a column whose height above a shared floor is exactly proportional to its amount, then folds forward onto the floor and runs toward the viewer as a widening strip ending in a front plate that carries the category label, the strips fanning out so the plates sit side by side in one row. Suits revenue by product, headcount by department, responses by channel or budget by program. Keep the supplied order and values exactly; never sort without an explicit request, invent values, round amounts or mix incomparable quantities. Give ${LIMITS.bars.min}–${LIMITS.bars.max} bars with labels of 1–${LIMITS.label} characters and finite numeric values of zero or more. Optional prefix of 1–${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1–${LIMITS.suffix} characters is the supplied common unit or magnitude. Never invent numbers, percentages, amounts or dates. ${presentationInstruction("that names the measure")}`;

const barProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", minimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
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
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const bars = requireList(value.bars, "bars", { ...LIMITS.bars, noun: "ribbons" }).map((bar, index) => {
    const field = `bars[${index}]`;
    requireObject(bar, field);
    requireKnownFields(bar, field, barProperties);
    if (!Number.isFinite(bar.value) || bar.value < 0) throw new TypeError(`${field}.value must be a finite number of zero or more`);
    return { label: requiredText(bar.label, `${field}.label`, { max: LIMITS.label }), value: bar.value };
  });
  return { ...presentationText(value), ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), bars };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFoldedRibbons(chart, measureText, options, localize);
  return { body: React.createElement(FoldedRibbonsBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
