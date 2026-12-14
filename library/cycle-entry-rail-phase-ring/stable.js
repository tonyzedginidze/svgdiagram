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
import { layoutDiagram, DiagramBody } from "./cycle-entry-rail-phase-ring.jsx";
export const id = "cycle-entry-rail-phase-ring";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
export const systemInstruction =
  "Show a one-time entry rail of two to three steps flowing into a continuing cycle of three to five stages. Each step and stage has title up to 22 characters and description up to 54 characters. Center up to 28 characters names the repeating activity. Supply steps and stages in execution order; clockwise ring order follows the entry at its left boundary. Entry steps occur once and are not part of the return loop. Do not imply observed completion, duration, priority or quantitative shares. This structure serves service setup, customer activation and community onboarding. " +
  presentationInstruction("that names the entry and ongoing activity");
const properties = { title: text(22), description: text(54) },
  records = (minItems, maxItems) => ({
    type: "array",
    minItems,
    maxItems,
    items: {
      type: "object",
      additionalProperties: false,
      properties,
      required: ["title", "description"],
    },
  });
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: text(28),
    steps: records(2, 3),
    stages: records(3, 5),
  },
  required: ["center", "steps", "stages"],
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const list = (key) =>
    requireList(value[key], key, {
      min: key === "steps" ? 2 : 3,
      max: key === "steps" ? 3 : 5,
      noun: key,
    }).map((s, i) => {
      requireKnownFields(s, `${key}[${i}]`, properties);
      return {
        title: requiredText(s.title, `${key}[${i}].title`, { max: 22 }),
        description: requiredText(s.description, `${key}[${i}].description`, {
          max: 54,
        }),
      };
    });
  const steps = list("steps"),
    stages = list("stages");
  requireDistinctText(
    steps.map((s) => s.title),
    "Entry titles",
  );
  requireDistinctText(
    stages.map((s) => s.title),
    "Cycle titles",
  );
  return {
    ...presentationText(value),
    center: requiredText(value.center, "center", { max: 28 }),
    steps,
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
