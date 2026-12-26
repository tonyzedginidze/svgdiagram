import React from "react";
import { DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, labelComparisonKey, presentationInstruction, presentationText, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { WheelBody, layoutWheel } from "./wheel-equal-segments-inner-labels-center-hub.jsx";

export const id = "wheel-equal-segments-inner-labels-center-hub";
const LIMITS = Object.freeze({ min: 3, max: 8, center: 32, label: 24 });
export const systemInstruction = `Show three to eight peer dimensions, capabilities or principles as equal wheel segments around their shared subject. Center names that subject in at most 32 characters. Segments follow the request's order, each with a distinct informative label of at most 24 characters. This design draws labels only, without descriptions, numeric scores or inferred proportions. Equal areas are schematic: they establish neither equal measurements nor equal importance. There are no arrows, steps or recurring sequence. Use the supplied concepts and your own knowledge for informative labels, and never invent numbers, percentages, amounts or dates. ${presentationInstruction("that names the wheel's subject")}`;
export const responseSchema = {
  type: "object", properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: { type: "string", minLength: 1, maxLength: LIMITS.center },
    segments: { type: "array", minItems: LIMITS.min, maxItems: LIMITS.max, items: {
      type: "object", properties: { label: { type: "string", minLength: 1, maxLength: LIMITS.label } }, required: ["label"],
    } },
  }, required: ["center", "segments"],
};
const SUPPORTED = new Set(["typography", "spacing", "alignment", "colors", "palette"]);
export const options = { ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => SUPPORTED.has(name))), accent: { type: "color", label: "Accent", optional: true } };
export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.segments, "segments", { min: LIMITS.min, max: LIMITS.max, noun: "segments" });
  const segments = value.segments.map((segment, index) => {
    requireObject(segment, `segments[${index}]`);
    return { label: requiredText(segment.label, `segments[${index}].label`, { max: LIMITS.label }) };
  });
  if (new Set(segments.map(segment => labelComparisonKey(segment.label))).size !== segments.length) throw new TypeError("segments must have distinct labels");
  return { ...presentationText(value), center: requiredText(value.center, "center", { max: LIMITS.center }), segments };
}
export function render({ title, subtext, center, segments }, { measureText, options, label }) {
  const layout = layoutWheel(segments, center, measureText, options, label);
  return { body: React.createElement(WheelBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
