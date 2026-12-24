import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { FootprintTrailBody, layoutFootprintTrail } from "./journey-footprint-trail.jsx";

export const id = "journey-footprint-trail";

const LIMITS = Object.freeze({ steps: { min: 4, max: 6 }, title: 24, description: 80 });

export const systemInstruction = `Show a journey of ${LIMITS.steps.min} to ${LIMITS.steps.max} steps as a trail of footprints walking a rising curve, one numbered pair of prints per step from the start at the bottom to the goal at the top, with each step's title and description beside its pair. Use for customer onboarding journeys, change programmes, career or learning paths, adoption stages or any ordered sequence of steps toward a goal.
Give the steps in order from first to last, each with a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what the person or team does or achieves in that step. Equal strides show order only, never duration or effort; never invent dates or numbers.
${presentationInstruction("that names the journey and its goal")}`;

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

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validStep(step, index) {
  const path = `steps[${index}]`;
  requireKnownFields(step, path, stepProperties);
  return {
    title: requiredText(step.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(step.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map((step) => step.title), "step titles");
  return { ...presentationText(value), steps };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFootprintTrail(parameters, measureText, options, localize);
  return { body: React.createElement(FootprintTrailBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
