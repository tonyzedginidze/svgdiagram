import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireList, requireObject, requiredText, optionalUnit } from "svgdiagram-ai/kit";
import { ColumnChartBody, layoutColumnChart } from "./chart-columns-baseline-end-values.jsx";

export const id = "chart-columns-baseline-end-values";
const LIMITS = Object.freeze({ bars: { min: 3, max: 10 }, label: 24, prefix: 3, suffix: 12 });

export const systemInstruction = `Show three to ten supplied amounts of one measure as vertical columns from a shared zero baseline, in the supplied order, usually ordered categories such as months, quarters, versions or stages. Keep the supplied order and values exactly; never sort without an explicit request, invent values, round amounts or mix incomparable quantities. Zero is valid, and a negative amount is valid: its column falls below the baseline. Give bars with labels of 1–${LIMITS.label} characters and finite numeric values. Optional prefix of 1–${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1–${LIMITS.suffix} characters is the supplied common unit or magnitude. Normalize supplied mixed magnitudes to one common magnitude without changing their values, only when the conversion is explicit and unambiguous. Several series, shares of one whole or trends of more than one measure need another chart. Never invent numbers, percentages, amounts or dates. Tiny values may have subpixel columns; their exact numeric labels remain visible. ${presentationInstruction("that names the measure")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    bars: {
      type: "array",
      minItems: LIMITS.bars.min,
      maxItems: LIMITS.bars.max,
      items: { type: "object", properties: { label: { type: "string", minLength: 1, maxLength: LIMITS.label }, value: { type: "number" } }, required: ["label", "value"] },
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
  requireList(value.bars, "bars", { ...LIMITS.bars, noun: "columns" });
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const bars = value.bars.map((bar, index) => {
    const field = `bars[${index}]`;
    requireObject(bar, field);
    if (!Number.isFinite(bar.value)) throw new TypeError(`${field}.value must be a finite number`);
    return { label: requiredText(bar.label, `${field}.label`, { max: LIMITS.label }), value: bar.value };
  });
  return { ...presentationText(value), ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), bars };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutColumnChart(chart, measureText, options, localize);
  return { body: React.createElement(ColumnChartBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
