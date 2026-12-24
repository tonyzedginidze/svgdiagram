import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, descendantTree, flattenTree, foundingUnion, familyInstruction, familySchema,
  presentationInstruction, presentationText, requireEveryPerson, requireKnownFields, validFamily,
} from "svgdiagram-ai/kit";
import { Body, measure } from "./family-tree-direct-line-stair.jsx";

export const id = "family-tree-direct-line-stair";
const limits = { explicitYears: true, people: [3, 6], unions: [2, 5], children: 1 };

export const systemInstruction = `One continuous stair descends from an ancestor to their latest listed descendant, one tread per person. Give a single direct line of three to six people in two to five unions. Each union names one parent and one child on that line.
${familyInstruction(limits)}
${presentationInstruction("that names the family or relationship")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...familySchema(limits) },
  required: ["people", "unions"],
};

export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const family = validFamily(value, limits);
  const root = descendantTree(family, foundingUnion(family));
  const entries = flattenTree(root);
  requireEveryPerson(family, new Set(entries.flatMap(entry => entry.people.map(person => person.id))), "the founder's family");
  if (entries.some(entry => entry.people.length !== 1) || family.unions.some(union => union.children.length !== 1)) {
    throw new TypeError("unions: each link on the direct line must have one parent and one child");
  }
  return { ...presentationText(value), ...family };
}

export function render({ title, subtext, ...family }, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(family, measureText, options, limits, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
