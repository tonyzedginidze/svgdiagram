import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, labelComparisonKey, optionalText, presentationInstruction, presentationText,
  requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { VennTwoBody, layoutVennTwo } from "./venn-two-circles-exclusive-shared-lists.jsx";

export const id = "venn-two-circles-exclusive-shared-lists";
const ELEMENTS = Object.freeze({ min: 1, max: 4, maxLength: 28 });
const NAME_MAX = 24;
export const systemInstruction = `Show two partially overlapping sets with known exclusive elements on both sides and known shared elements, such as delivery versus collection features or the capabilities of two roles. Circle areas are schematic and do not encode quantities.
Give exactly two sets with distinct names up to24 characters and one to four elements up to28 characters each. Each set's elements belong only to that set, excluding the other. Give overlap one to four elements up to28 characters that belong to both sets, and an optional label up to24 characters naming that shared region. Preserve element order and never repeat an element within or across regions. Use the request's facts and established knowledge to state specific, informative memberships. Never invent amounts, counts, percentages, measurements or dates. ${presentationInstruction("that names the two-set comparison")}`;
const elementsSchema = { type: "array", minItems: ELEMENTS.min, maxItems: ELEMENTS.max, items: { type: "string", minLength: 1, maxLength: ELEMENTS.maxLength } };
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    sets: { type: "array", minItems: 2, maxItems: 2, items: { type: "object", properties: { name: { type: "string", minLength: 1, maxLength: NAME_MAX }, elements: elementsSchema }, required: ["name", "elements"] } },
    overlap: { type: "object", properties: { label: { type: "string", minLength: 1, maxLength: NAME_MAX }, elements: elementsSchema }, required: ["elements"] },
  },
  required: ["sets", "overlap"],
};
export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  alignment: DESIGN_STYLE_OPTIONS.alignment,
  accent: { type: "color", label: "Accent", optional: true },
};

function validElements(value, field, seen) {
  requireList(value, field, { ...ELEMENTS, noun: "elements" });
  return value.map((element, index) => {
    const text = requiredText(element, `${field}[${index}]`, { max: ELEMENTS.maxLength });
    const key = labelComparisonKey(text);
    if (seen.has(key)) throw new TypeError(`${field}[${index}] repeats an element; each element belongs in exactly one exclusive or shared region`);
    seen.add(key);
    return text;
  });
}
export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.sets, "sets", { min: 2, max: 2, noun: "sets" });
  const seen = new Set();
  const sets = value.sets.map((set, index) => {
    const field = `sets[${index}]`;
    requireObject(set, field);
    return { name: requiredText(set.name, `${field}.name`, { max: NAME_MAX }), elements: validElements(set.elements, `${field}.elements`, seen) };
  });
  if (labelComparisonKey(sets[0].name) === labelComparisonKey(sets[1].name)) throw new TypeError("sets must have distinct names");
  requireObject(value.overlap, "overlap");
  const label = optionalText(value.overlap.label, "overlap.label", { max: NAME_MAX });
  return { ...presentationText(value), sets, overlap: { ...(label !== undefined && { label }), elements: validElements(value.overlap.elements, "overlap.elements", seen) } };
}
export function render(parameters, { measureText, options, label }) {
  const layout = layoutVennTwo(parameters, measureText, options, label);
  return { body: React.createElement(VennTwoBody, { layout, options }), width: layout.width, height: layout.height, text: { title: parameters.title, subtext: parameters.subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
