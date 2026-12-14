import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { FloorRunwaysBody, layoutFloorRunways } from "./list-numbered-blocks-floor-runways.jsx";

export const id = "list-numbered-blocks-floor-runways";

const LIMITS = Object.freeze({ steps: { min: 3, max: 6 }, title: 28, description: 90 });

export const systemInstruction = `Show ${LIMITS.steps.min} to ${LIMITS.steps.max} ordered points as numbered solid blocks stepping down one diagonal, each block standing at the end of its own runway on the floor that carries the point's title and description. Use for strategic priorities, rollout steps, onboarding stages, method principles or quarterly goals.
Give the points in order, each with a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what that point involves. The order and equal spacing show sequence only, never size, effort, duration or value; never invent numbers or dates.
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
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map((step) => step.title), "step titles");
  return { ...presentationText(value), steps };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutFloorRunways(parameters, measureText, options);
  return { body: React.createElement(FloorRunwaysBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
