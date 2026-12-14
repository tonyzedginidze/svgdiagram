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
} from "./process-fitted-tiles-turning-sequence.jsx";
export const id = "process-fitted-tiles-turning-sequence";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
export const systemInstruction =
  "Show four to eight ordered steps as a fitted turning sequence of broad interlocking fields. Each step has title up to 24 characters and description up to 62 characters. Preserve supplied order through the first row, turn at its end and continue in reverse across the second row. The fields show sequence and adjacent handoffs, not task duration, dependency guarantees or completion. Use for recruitment, editorial production or vendor onboarding. " +
  presentationInstruction("that names the ordered workflow");
const properties = { title: text(24), description: text(62) };
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: 4,
      maxItems: 8,
      items: {
        type: "object",
        additionalProperties: false,
        properties,
        required: ["title", "description"],
      },
    },
  },
  required: ["steps"],
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", {
    min: 4,
    max: 8,
    noun: "steps",
  }).map((s, i) => {
    requireKnownFields(s, `steps[${i}]`, properties);
    return {
      title: requiredText(s.title, `steps[${i}].title`, { max: 24 }),
      description: requiredText(s.description, `steps[${i}].description`, {
        max: 62,
      }),
    };
  });
  requireDistinctText(
    steps.map((s) => s.title),
    "Step titles",
  );
  return { ...presentationText(value), steps };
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
