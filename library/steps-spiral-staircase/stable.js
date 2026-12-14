import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { SpiralStaircaseBody, layoutSpiralStaircase } from "./steps-spiral-staircase.jsx";

export const id = "steps-spiral-staircase";

const LIMITS = Object.freeze({ steps: { min: 4, max: 8 }, title: 28, description: 80 });

export const systemInstruction = `Show ${LIMITS.steps.min} to ${LIMITS.steps.max} steps as a spiral staircase of solid wedge-shaped treads climbing around a curve, each tread numbered, with every step's title and description beside the stair on the side where its tread turns. Use for a climb of many small stages: maturity levels, a career or learning ladder, a product's growth stages, a long implementation plan.
Give the steps from the first (lowest) to the last (highest), each with a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what that step involves. Equal treads show order only, never duration or effort; never invent numbers or dates.
${presentationInstruction("that names the climb")}`;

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
  const layout = layoutSpiralStaircase(parameters, measureText, options);
  return { body: React.createElement(SpiralStaircaseBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
