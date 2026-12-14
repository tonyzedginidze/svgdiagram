import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { TiltedRingSequenceBody, layoutTiltedRingSequence } from "./process-tilted-ring-sequence.jsx";

export const id = "process-tilted-ring-sequence";

const LIMITS = Object.freeze({ steps: { min: 3, max: 6 }, title: 28, description: 90 });

const stepProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const systemInstruction =
  `Show a sequence of ${LIMITS.steps.min} to ${LIMITS.steps.max} steps as a row of thick hollow rings turned toward the viewer, each ring overlapping the next in order with its step number on its face, and each step's title and description set alternately below and above its ring. ` +
  "Suits onboarding journeys, implementation phases, sales and hiring processes, product launch plans and service delivery steps, where one step leads to the next. " +
  "Give the steps in the order they happen. " +
  `Each step has a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what happens in that step. ` +
  "Use the facts the request gives and your own knowledge to make the descriptions specific. Equal rings show order only, never duration, size or effort; never invent numbers, percentages or dates. " +
  presentationInstruction("that names the process");

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: LIMITS.steps.min,
      maxItems: LIMITS.steps.max,
      items: { type: "object", additionalProperties: false, properties: stepProperties, required: ["title", "description"] },
    },
  },
  required: ["steps"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

function validStep(step, index) {
  const path = `steps[${index}]`;
  requireObject(step, path);
  requireKnownFields(step, path, stepProperties);
  return {
    title: requiredText(step.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(step.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map((step) => step.title), "step titles");
  return { ...presentationText(value), steps };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutTiltedRingSequence(parameters, measureText);
  return {
    body: React.createElement(TiltedRingSequenceBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
