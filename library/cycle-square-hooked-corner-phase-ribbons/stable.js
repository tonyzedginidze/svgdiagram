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
} from "./cycle-square-hooked-corner-phase-ribbons.jsx";
export const id = "cycle-square-hooked-corner-phase-ribbons";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
export const systemInstruction =
  "Show a continuing four-stage cycle as connected square-corner phase ribbons around one shared center. Supply center up to 32 characters and exactly four stages, each title up to 24 characters and description up to 58 characters. The four stages occupy the four structural corners clockwise from upper right. Preserve supplied order and recurrence; no duration, completion or numerical weight is implied. Suitable for planning, service improvement and editorial operating rhythms. " +
  presentationInstruction("that names the repeating activity");
const properties = { title: text(24), description: text(58) };
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: text(32),
    stages: {
      type: "array",
      minItems: 4,
      maxItems: 4,
      items: {
        type: "object",
        additionalProperties: false,
        properties,
        required: ["title", "description"],
      },
    },
  },
  required: ["center", "stages"],
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", {
    min: 4,
    max: 4,
    noun: "corner phases",
  }).map((s, i) => {
    requireKnownFields(s, `stages[${i}]`, properties);
    return {
      title: requiredText(s.title, `stages[${i}].title`, { max: 24 }),
      description: requiredText(s.description, `stages[${i}].description`, {
        max: 58,
      }),
    };
  });
  requireDistinctText(
    stages.map((s) => s.title),
    "Phase titles",
  );
  return {
    ...presentationText(value),
    center: requiredText(value.center, "center", { max: 32 }),
    stages,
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
