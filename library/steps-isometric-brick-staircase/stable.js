import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { BrickStaircaseBody, layoutBrickStaircase } from "./steps-isometric-brick-staircase.jsx";

export const id = "steps-isometric-brick-staircase";

const LIMITS = Object.freeze({ steps: { min: 3, max: 5 }, title: 22, description: 90 });

export const systemInstruction = `Show ${LIMITS.steps.min} to ${LIMITS.steps.max} steps that build on each other as toy bricks stacked into a rising staircase, each brick numbered with its title on its face and its description beneath it. Use for capability or maturity growth, building a team or product step by step, learning paths, and any progression where each step rests on the one before.
Give the steps from the first (lowest) to the last (highest), each with a title of 1 to ${LIMITS.title} characters (short enough to sit on its brick) and a description of 1 to ${LIMITS.description} characters saying specifically what that step adds. Equal steps show order and dependence only, never size or time; never invent numbers or dates.
${presentationInstruction("that names what is being built")}`;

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
  const layout = layoutBrickStaircase(parameters, measureText, options);
  return { body: React.createElement(BrickStaircaseBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
