import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { SegmentedPencilBody, layoutSegmentedPencil } from "./list-segmented-pencil.jsx";

export const id = "list-segmented-pencil";

const LIMITS = Object.freeze({ steps: { min: 3, max: 6 }, title: 22, description: 96 });

export const systemInstruction = `Show ${LIMITS.steps.min} to ${LIMITS.steps.max} numbered points as a pencil whose colored facets bend out of its body into stacked bars, each bar carrying one point's title, with its number and description beside it. Use for writing or planning steps, content guidelines, a brief's key messages, study or training stages, or any short ordered list about creating something.
Give the steps in order, each with a title of 1 to ${LIMITS.title} characters (short enough to sit in its bar) and a description of 1 to ${LIMITS.description} characters saying specifically what the point means or involves. Never invent numbers or dates.
${presentationInstruction("that names the list")}`;

const stepProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: { type: "array", minItems: LIMITS.steps.min, maxItems: LIMITS.steps.max, items: { type: "object", additionalProperties: false, properties: stepProperties, required: ["title", "description"] } },
  },
  required: ["steps"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validStep(step, index) {
  const path = `steps[${index}]`;
  requireKnownFields(step, path, stepProperties);
  return { title: requiredText(step.title, `${path}.title`, { max: LIMITS.title }), description: requiredText(step.description, `${path}.description`, { max: LIMITS.description }) };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map((step) => step.title), "step titles");
  return { ...presentationText(value), steps };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutSegmentedPencil(parameters, measureText, options);
  return { body: React.createElement(SegmentedPencilBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
