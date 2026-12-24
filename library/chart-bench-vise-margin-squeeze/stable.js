import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { BenchViseBody, layoutBenchVise } from "./chart-bench-vise-margin-squeeze.jsx";

export const id = "chart-bench-vise-margin-squeeze";

const LIMITS = Object.freeze({ min: 3, max: 8, label: 12, side: 28 });

export const systemInstruction = `Show a margin squeeze in a bench vise: a block between the jaws whose width is the latest percentage, to scale from the fixed jaw, and a rule along the base marking where the moving jaw stood in each earlier period, with the two jaws labelled by the pressures closing them. Use for a margin or buffer squeezed between two pressures over time: gross margin between price pressure and rising costs, schedule slack between a fixed deadline and growing scope, headcount buffer between hiring freezes and attrition.
Give periods, ${LIMITS.min} to ${LIMITS.max} in time order, each with label (1 to ${LIMITS.label} characters, such as Q1 2026) and value, the supplied percentage for that period (more than 0, at most 100); the latest period is the block in the vise. Give leftLabel, the pressure behind the fixed jaw, and rightLabel, the pressure driving the moving jaw (1 to ${LIMITS.side} characters each). Use only supplied values; never invent or estimate them. The change since the first period is derived.
${presentationInstruction("that names what is being squeezed")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    periods: {
      type: "array",
      minItems: LIMITS.min,
      maxItems: LIMITS.max,
      description: "Periods in time order; the latest is the block in the vise.",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          label: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Period name." },
          value: { type: "number", exclusiveMinimum: 0, maximum: 100, description: "Supplied percentage for the period." },
        },
        required: ["label", "value"],
      },
    },
    leftLabel: { type: "string", minLength: 1, maxLength: LIMITS.side, description: "The pressure behind the fixed jaw." },
    rightLabel: { type: "string", minLength: 1, maxLength: LIMITS.side, description: "The pressure driving the moving jaw." },
  },
  required: ["periods", "leftLabel", "rightLabel"],
};

export const options = {
  accent: { type: "color", label: "Squeezed block", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const periods = requireList(value.periods, "periods", { min: LIMITS.min, max: LIMITS.max, noun: "periods" }).map((period, index) => {
    const field = `periods[${index}]`;
    requireKnownFields(requireObject(period, field), field, responseSchema.properties.periods.items.properties);
    const amount = requiredNumber(period.value, `${field}.value`, { min: 0, max: 100 });
    if (amount <= 0) throw new TypeError(`${field}.value must be more than 0`);
    return { label: requiredText(period.label, `${field}.label`, { max: LIMITS.label }), value: amount };
  });
  requireDistinctText(periods.map((period) => period.label), "periods labels");
  return {
    ...presentationText(value), periods,
    leftLabel: requiredText(value.leftLabel, "leftLabel", { max: LIMITS.side }),
    rightLabel: requiredText(value.rightLabel, "rightLabel", { max: LIMITS.side }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBenchVise(parameters, measureText, options, localize);
  return { body: React.createElement(BenchViseBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
