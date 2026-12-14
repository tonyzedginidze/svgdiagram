import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { PinwheelCuboidsBody, layoutPinwheelCuboids } from "./steps-isometric-pinwheel-cuboids.jsx";

export const id = "steps-isometric-pinwheel-cuboids";

const LIMITS = Object.freeze({ steps: { min: 4, max: 4 }, title: 24, description: 80 });

export const systemInstruction = `Show ${LIMITS.steps.min} ordered steps as a compact 2x2 isometric pinwheel tower of solid numbered cuboids climbing upward from front (01) to left (02), right (03), and back (04), with each step resting one uniform rise higher on a neutral pedestal. Left and right callout columns show each step's numbered pill, title, and description connected by a horizontal leader to its block. Use for four progressive stages or maturity levels across any subject: a rollout roadmap, a security or data maturity model, an onboarding progression, or an operational transformation.
Give exactly ${LIMITS.steps.min} steps ordered from step 1 (lowest) to step 4 (highest), each with a distinct title of 1 to ${LIMITS.title} characters and a concrete description of 1 to ${LIMITS.description} characters explaining what that stage involves. Equal step rises show order only, never duration, effort, or quantities; never invent numbers, percentages, or dates.
${presentationInstruction("that names the four-stage progression")}`;

const stepProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: LIMITS.steps.min,
      maxItems: LIMITS.steps.max,
      items: {
        type: "object",
        additionalProperties: false,
        properties: stepProperties,
        required: ["title", "description"],
      },
    },
  },
  required: ["steps"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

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
  const layout = layoutPinwheelCuboids({ steps: parameters.steps }, measureText, options);
  return { body: React.createElement(PinwheelCuboidsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
