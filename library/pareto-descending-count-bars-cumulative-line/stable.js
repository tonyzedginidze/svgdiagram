import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireObject,
  requiredText,
  requireList,
  requireDistinctText,
  PLOT_STYLE_OPTIONS,
  requiredNumber,
  sumAmounts,
  optionalUnit,
} from "svgdiagram-ai/kit";
import {
  layoutPareto,
  ParetoBody,
} from "./pareto-descending-count-bars-cumulative-line.jsx";
export const id = "pareto-descending-count-bars-cumulative-line";
export const systemInstruction = `Show a Pareto chart of two to eight distinct category labels of 1–28 characters and supplied nonnegative safe integer counts of one common quantity. Optional unit of 1–12 names that quantity. Counts must have a positive safe integer total. Sort descending by count, preserving supplied order for ties, because this is the named Pareto view. Derive the cumulative percent of the complete supplied total. Retain zero categories and exact counts; do not invent an 80-percent cutoff or assert a universal 80/20 rule. Never invent source numbers, dates, assignments or relationships. ${presentationInstruction("that names the supplied subject")}`;
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {
      type: "string",
      minLength: 1,
      maxLength: 12,
    },
    bars: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: {
            type: "string",
            minLength: 1,
            maxLength: 28,
          },
          count: {
            type: "integer",
            minimum: 0,
          },
        },
        required: ["label", "count"],
      },
      minItems: 2,
      maxItems: 8,
    },
  },
  required: ["bars"],
};
export const options = {
  ...Object.fromEntries(
    Object.entries(PLOT_STYLE_OPTIONS).filter(
      ([key]) => !["colors", "palette"].includes(key),
    ),
  ),
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(v) {
  requireObject(v, "parameters");
  requireList(v.bars, "bars", { min: 2, max: 8, noun: "categories" });
  const bars = v.bars.map((b, i) => {
    requireObject(b, `bars[${i}]`);
    return {
      label: requiredText(b.label, `bars[${i}].label`, { max: 28 }),
      count: requiredNumber(b.count, `bars[${i}].count`, {
        min: 0,
        integer: true,
      }),
    };
  });
  requireDistinctText(
    bars.map((b) => b.label),
    "bars[].label",
  );
  const total = sumAmounts(bars.map((b) => b.count));
  if (!Number.isSafeInteger(total) || total <= 0)
    throw new TypeError("Pareto counts need a positive safe integer total");
  const unit = optionalUnit(v.unit, "unit", { max: 12 });
  return { ...presentationText(v), ...(unit !== undefined && { unit }), bars };
}
export function render({ title, subtext, ...v }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPareto(v, measureText, options, localize);
  return {
    body: React.createElement(ParetoBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}
export default {
  id,
  systemInstruction,
  responseSchema,
  options,
  validate,
  render,
};
