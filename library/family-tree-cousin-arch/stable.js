import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, descendantTree, flattenTree, foundingUnion, familyInstruction, familySchema,
  presentationInstruction, presentationText, requireEveryPerson, requireKnownFields, validFamily,
} from "svgdiagram-ai/kit";
import { Body, measure } from "./family-tree-cousin-arch.jsx";

export const id = "family-tree-cousin-arch";
const limits = { explicitYears: true, people: [5, 6], unions: [3, 3], children: 2 };

export const systemInstruction = `Two descent paths meet at a common grandparent or couple at the crown of an arch. Give five or six people in exactly three unions: one union for their shared grandparent or grandparents with two children, then one union per child with their own child. Include only people on those paths.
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
  if (root.children.length !== 2 || root.children.some(child => child.people.length !== 1 || child.children.length !== 1 || child.children[0].children.length)) {
    throw new TypeError("unions: show two siblings with exactly one child each, and their shared parent or parents");
  }
  return { ...presentationText(value), ...family };
}

export function render({ title, subtext, ...family }, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(family, measureText, options, limits, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
