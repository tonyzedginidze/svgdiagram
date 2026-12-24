import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { DistributionCutBody, layoutDistributionCut } from "./chart-distribution-threshold-cut.jsx";

export const id = "chart-distribution-threshold-cut";
export const systemInstruction = `Compare observed counts per interval and cumulative shares at the upper edges of those intervals. Use for delivery time, service turnaround or manufacturing tolerances. Give a measured variable label up to 22 characters and a unit up to 12 characters. Supply the first lower edge as a whole start from -1000000 to 1000000 and a whole binWidth from 1 to 1000000. Give a supplied threshold at a strictly interior bin boundary. Supply 5 to 10 whole counts from 0 to 100000000 in ascending interval order, with at least one observation overall. Intervals include their lower edge and exclude their upper edge. The denominator is the sum of the supplied counts. Never invent values or fill a missing interval. ${presentationInstruction("that names the observed distribution")}`;
const LIMITS = Object.freeze({ counts: { min: 5, max: 10 }, label: 22, unit: 12, magnitude: 1e6, count: 1e8 });

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    label: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Exact supplied name of the measured variable, including its original accents and spelling." },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Exact supplied name or symbol of the unit of measure. Copy it without abbreviating or translating it." },
    start: { type: "integer", minimum: -LIMITS.magnitude, maximum: LIMITS.magnitude },
    binWidth: { type: "integer", minimum: 1, maximum: LIMITS.magnitude },
    threshold: { type: "integer", minimum: 1 - LIMITS.magnitude, maximum: LIMITS.counts.max * LIMITS.magnitude },
    counts: {
      type: "array", minItems: LIMITS.counts.min, maxItems: LIMITS.counts.max,
      items: { type: "integer", minimum: 0, maximum: LIMITS.count },
    },
  },
  required: ["label", "unit", "start", "binWidth", "threshold", "counts"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const label = requiredText(input.label, "label", { max: LIMITS.label });
  const unit = requiredText(input.unit, "unit", { max: LIMITS.unit });
  const start = requiredNumber(input.start, "start", { min: -LIMITS.magnitude, max: LIMITS.magnitude, integer: true });
  const binWidth = requiredNumber(input.binWidth, "binWidth", { min: 1, max: LIMITS.magnitude, integer: true });
  const counts = requireList(input.counts, "counts", { ...LIMITS.counts, noun: "bin counts" }).map((count, i) =>
    requiredNumber(count, `counts[${i}]`, { min: 0, max: LIMITS.count, integer: true }));
  const threshold = requiredNumber(input.threshold, "threshold", { min: start + binWidth, max: start + (counts.length - 1) * binWidth, integer: true });
  if ((threshold - start) % binWidth) throw new TypeError("threshold must sit at an interior bin boundary");
  if (!counts.some(Boolean)) throw new TypeError("At least one bin must have observations");
  return { ...presentationText(input), label, unit, start, binWidth, threshold, counts };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDistributionCut(parameters, measureText, options, localize);
  return { body: React.createElement(DistributionCutBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
