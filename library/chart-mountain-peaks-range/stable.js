import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, optionalUnit, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { MountainRangeBody, layoutMountainRange } from "./chart-mountain-peaks-range.jsx";

export const id = "chart-mountain-peaks-range";

const LIMITS = Object.freeze({ bars: { min: 3, max: 6 }, label: 24, description: 72, unit: 12 });

export const systemInstruction = `Compare ${LIMITS.bars.min} to ${LIMITS.bars.max} positive numeric values as overlapping faceted mountain peaks rising from a shared zero baseline against a left elevation scale, with each peak's exact summit at its scaled value, its formatted value above the apex, and its label and optional description below the baseline. Use for revenue milestones, quarterly pipeline growth, adoption targets, regional output, or capacity comparisons across periods or categories.
Give unit (optional, up to ${LIMITS.unit} characters, such as $M, k, %, or ms) when the request supplies a shared unit or currency magnitude; omit it when values are plain counts.
Give ${LIMITS.bars.min} to ${LIMITS.bars.max} bars in the request's order, each with a distinct label of 1 to ${LIMITS.label} characters, value as a positive finite number greater than 0, and an optional description of 1 to ${LIMITS.description} characters adding specific context. Use only supplied numbers; never invent, estimate, or round them.
${presentationInstruction("that names the compared quantities")}`;

const barProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0, description: "Positive numeric value plotted on the shared zero-anchored elevation scale." },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", maxLength: LIMITS.unit, description: "Optional shared unit or currency magnitude for the values, such as $M, k, %, or ms." },
    bars: {
      type: "array",
      minItems: LIMITS.bars.min,
      maxItems: LIMITS.bars.max,
      items: {
        type: "object",
        additionalProperties: false,
        properties: barProperties,
        required: ["label", "value"],
      },
    },
  },
  required: ["bars"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validBar(bar, index) {
  const path = `bars[${index}]`;
  requireObject(bar, path);
  requireKnownFields(bar, path, barProperties);
  const value = requiredNumber(bar.value, `${path}.value`, { min: 0 });
  if (value <= 0) throw new TypeError(`${path}.value must be greater than 0`);
  const description = optionalText(bar.description, `${path}.description`, { max: LIMITS.description });
  return {
    label: requiredText(bar.label, `${path}.label`, { max: LIMITS.label }),
    value,
    ...(description !== undefined && { description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const bars = requireList(value.bars, "bars", { ...LIMITS.bars, noun: "bars" }).map(validBar);
  requireDistinctText(bars.map((bar) => bar.label), "bar labels");
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  return {
    ...presentationText(value),
    ...(unit !== undefined && { unit }),
    bars,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMountainRange(parameters, measureText, options, localize);
  return {
    body: React.createElement(MountainRangeBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
