import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireKnownFields,
  requireList,
  requiredText,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import {
  layoutDiagram,
  DiagramBody,
} from "./framework-diamond-perspectives-shared-core.jsx";
export const id = "framework-diamond-perspectives-shared-core";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
export const systemInstruction =
  "Show four named peer perspectives as broad diamond facets around a shared core premise. Supply center up to 30 characters and exactly four groups, each name up to 24 characters and description up to 60 characters. The four facets occupy the structural top, right, bottom and left positions in supplied order; they are peer perspectives rather than measured weights or phases. Suitable for program plans, career development and partnership design. The core names their shared premise without implying dependencies or assessed alignment. " +
  presentationInstruction("that names the shared plan");
const properties = { name: text(24), description: text(60) };
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: text(30),
    groups: {
      type: "array",
      minItems: 4,
      maxItems: 4,
      items: {
        type: "object",
        additionalProperties: false,
        properties,
        required: ["name", "description"],
      },
    },
  },
  required: ["center", "groups"],
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const groups = requireList(value.groups, "groups", {
    min: 4,
    max: 4,
    noun: "diamond facets",
  }).map((g, i) => {
    requireKnownFields(g, `groups[${i}]`, properties);
    return {
      name: requiredText(g.name, `groups[${i}].name`, { max: 24 }),
      description: requiredText(g.description, `groups[${i}].description`, {
        max: 60,
      }),
    };
  });
  requireDistinctText(
    groups.map((g) => g.name),
    "Perspective names",
  );
  return {
    ...presentationText(value),
    center: requiredText(value.center, "center", { max: 30 }),
    groups,
  };
}
export function render(parameters, { measureText }) {
  const layout = layoutDiagram(parameters, measureText);
  return {
    body: React.createElement(DiagramBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}
export default { id, systemInstruction, responseSchema, validate, render };
