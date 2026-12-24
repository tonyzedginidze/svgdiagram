import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { MarginMixBody, layoutMarginMix } from "./finance-margin-mix-relief.jsx";

export const id = "finance-margin-mix-relief";
export const systemInstruction = `Compare the revenue and contribution of product lines, channels, or regions on a shared accounting basis. Give one monetary unit up to 12 characters and three to six segments in the supplied order. Give each segment a distinct label up to 22 characters, revenue from 0.000001 to 1,000,000,000, and signed contribution between negative revenue and positive revenue, including zero. All values describe the same reporting period and accounting basis. Width derives from revenue and signed height derives from contribution divided by revenue. Totals and blended margin derive from the supplied data, with no invented amounts or categories. ${presentationInstruction("that names the contribution mix")}`;
const LIMITS = Object.freeze({ segments: { min: 3, max: 6 }, label: 22, unit: 12, amount: 1e9 });
const segmentProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  revenue: { type: "number", minimum: 0.000001, maximum: LIMITS.amount },
  contribution: { type: "number", minimum: -LIMITS.amount, maximum: LIMITS.amount },
};

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    segments: {
      type: "array", minItems: LIMITS.segments.min, maxItems: LIMITS.segments.max,
      items: { type: "object", additionalProperties: false, properties: segmentProperties, required: Object.keys(segmentProperties) },
    },
  },
  required: ["unit", "segments"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const unit = requiredText(input.unit, "unit", { max: LIMITS.unit });
  const segments = requireList(input.segments, "segments", { ...LIMITS.segments, noun: "segments" }).map((segment, i) => {
    const field = `segments[${i}]`;
    requireKnownFields(segment, field, segmentProperties);
    const revenue = requiredNumber(segment.revenue, `${field}.revenue`, { min: segmentProperties.revenue.minimum, max: LIMITS.amount });
    return {
      label: requiredText(segment.label, `${field}.label`, { max: LIMITS.label }),
      revenue,
      contribution: requiredNumber(segment.contribution, `${field}.contribution`, { min: -revenue, max: revenue }),
    };
  });
  requireDistinctText(segments.map(({ label }) => label), "segment labels");
  return { ...presentationText(input), unit, segments };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMarginMix(parameters, measureText, options, localize);
  return { body: React.createElement(MarginMixBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
