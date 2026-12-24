import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, descendantTree, flattenTree, foundingUnion, familyInstruction, familySchema,
  presentationInstruction, presentationText, requireEveryPerson, requireKnownFields, validFamily,
} from "svgdiagram-ai/kit";
import { Body, measure } from "./family-tree-descendant-terraces.jsx";

export const id = "family-tree-descendant-terraces";
const limits = { explicitYears: true, people: [2, 16], unions: [1, 5], children: 4 };

export const systemInstruction = `Each descendant household occupies the span of its children on the terrace below. Partners share a face. Use for two or three generations descending from one household, with up to six terminal households.
Give two to sixteen people and one to five unions, with at most four children in each union.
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
  if (!root.children.length || entries.some(entry => entry.depth > 2) || entries.filter(entry => !entry.children.length).length > 6) {
    throw new TypeError("unions: show two or three generations and at most six terminal households");
  }
  return { ...presentationText(value), ...family };
}

export function render({ title, subtext, ...family }, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(family, measureText, options, limits, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
