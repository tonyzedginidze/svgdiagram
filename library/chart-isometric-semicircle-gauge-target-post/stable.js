import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText,
  requireKnownFields, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { SemicircleGaugeBody, layoutSemicircleGauge } from "./chart-isometric-semicircle-gauge-target-post.jsx";

export const id = "chart-isometric-semicircle-gauge-target-post";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, label: text(28), start: { type: "number" }, end: { type: "number" }, value: { type: "number" }, target: { type: "number" }, targetLabel: text(16), prefix: text(3), suffix: text(12) },
  required: ["label", "start", "end", "value", "target", "targetLabel"],
};
export const systemInstruction = `Show one supplied bounded measurement as a thick semicircle gauge with a target post. Suitable for quota attainment, project completion or capacity use. Give label up to 28 characters naming the measure, finite start and end bounds with start strictly below end, the finite current value within those bounds, and a finite supplied target within those bounds. Give targetLabel up to 16 characters naming that reference. Optional prefix up to 3 characters and suffix up to 12 preserve the supplied common units. The arc begins at the left bound and runs through the back of the half-ring to the right bound; only angular position encodes values, never solid thickness or post height. Preserve every supplied value and unit, including zero and equality; never invent bounds, targets, numbers, dates or favorable classifications. ${presentationInstruction("that names the bounded measurement")}`;
export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish, accent: { type: "color", label: "Current value", optional: true } };

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const start = requiredNumber(value.start, "start"), end = requiredNumber(value.end, "end");
  if (start >= end) throw new TypeError("start must be strictly below end");
  const prefix = optionalUnit(value.prefix, "prefix", { max: 3 }), suffix = optionalUnit(value.suffix, "suffix", { max: 12 });
  return {
    ...presentationText(value),
    label: requiredText(value.label, "label", { max: 28 }), start, end,
    value: requiredNumber(value.value, "value", { min: start, max: end }),
    target: requiredNumber(value.target, "target", { min: start, max: end }),
    targetLabel: requiredText(value.targetLabel, "targetLabel", { max: 16 }),
    ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSemicircleGauge(parameters, measureText, options, localize);
  return { body: React.createElement(SemicircleGaugeBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
