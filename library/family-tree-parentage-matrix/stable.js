import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, descendantTree, flattenTree, foundingUnion, familyInstruction, familySchema,
  presentationInstruction, presentationText, requireEveryPerson, requireKnownFields, validFamily,
} from "svgdiagram-ai/kit";
import { Body, measure } from "./family-tree-parentage-matrix.jsx";

export const id = "family-tree-parentage-matrix";
const limits = { explicitYears: true, people: [2, 12], unions: [1, 5], children: 5 };

export const systemInstruction = `A row for each child intersects one column per recorded parent. Linked marks in a row identify co-parents. Use to look up direct parentage across one extended family, with up to six parents and eight children. Each union needs a child.
Give two to twelve people and one to five unions, with one to five children in each union.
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
  if (family.unions.some(union => !union.children.length) || family.unions.flatMap(union => union.parents).length > 6 || family.unions.flatMap(union => union.children).length > 8) {
    throw new TypeError("unions: include one or more children per union, at most six parents and eight children in total");
  }
  return { ...presentationText(value), ...family };
}

export function render({ title, subtext, ...family }, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(family, measureText, options, limits, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
