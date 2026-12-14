import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { BookStaircaseBody, layoutBookStaircase } from "./steps-book-stack-staircase.jsx";

export const id = "steps-book-stack-staircase";

const LIMITS = Object.freeze({ steps: { min: 3, max: 6 }, title: 24, description: 90, goal: 40 });

export const systemInstruction = `Show ${LIMITS.steps.min} to ${LIMITS.steps.max} levels that build on each other as hardcover books stacked into a rising staircase, each book's spine numbered and titled and its description beside it, with an optional goal marked by a graduation cap on the top book. Use for learning paths, curricula, certification levels, knowledge or skill building, and any progression where each level rests on the one before.
Give the steps from the first (bottom book) to the last (top book), each with a title of 1 to ${LIMITS.title} characters (short enough to fit on a spine) and a description of 1 to ${LIMITS.description} characters saying specifically what that level adds. Optionally give goal, 1 to ${LIMITS.goal} characters naming what the whole path leads to; leave it out when the request names no goal. Equal books show order and dependence only, never size, effort or time; never invent numbers or dates.
${presentationInstruction("that names what is being learned or built")}`;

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
    goal: { type: "string", minLength: 1, maxLength: LIMITS.goal },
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
  const goal = optionalText(value.goal, "goal", { max: LIMITS.goal });
  return { ...presentationText(value), steps, ...(goal === undefined ? {} : { goal }) };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutBookStaircase(parameters, measureText, options);
  return { body: React.createElement(BookStaircaseBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
