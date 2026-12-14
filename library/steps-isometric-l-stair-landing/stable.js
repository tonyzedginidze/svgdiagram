import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { LStairBody, layoutLStair } from "./steps-isometric-l-stair-landing.jsx";

export const id = "steps-isometric-l-stair-landing";

const LIMITS = Object.freeze({ steps: { min: 4, max: 8 }, title: 22, description: 80 });

export const systemInstruction = `Show ${LIMITS.steps.min} to ${LIMITS.steps.max} steps as an isometric L-shaped staircase of solid numbered blocks: a first flight climbs to a larger corner landing, turns a right angle, and a second flight climbs on. Every step's title and description stands beside the stair with a leader, first-flight steps on the left and the landing and second flight on the right. Use for a plan that changes direction partway: a pivot after a pilot, a two-phase roadmap, a migration that switches from preparation to rollout, a career move between two tracks.
Give the steps from the first (lowest) to the last (highest), each with a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what that step involves. highlight.title is the exact title of the step where the plan turns, which becomes the corner landing; it is never the first or the last step. Equal steps show order only, never duration or effort; never invent numbers or dates.
${presentationInstruction("that names the climb and its turn")}`;

const stepProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};
const highlightProperties = { title: { type: "string", minLength: 1, maxLength: LIMITS.title } };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: { type: "array", minItems: LIMITS.steps.min, maxItems: LIMITS.steps.max, items: { type: "object", additionalProperties: false, properties: stepProperties, required: ["title", "description"] } },
    highlight: { type: "object", additionalProperties: false, properties: highlightProperties, required: ["title"] },
  },
  required: ["steps", "highlight"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validStep(step, index) {
  const path = `steps[${index}]`;
  requireKnownFields(step, path, stepProperties);
  return { title: requiredText(step.title, `${path}.title`, { max: LIMITS.title }), description: requiredText(step.description, `${path}.description`, { max: LIMITS.description }) };
}

function landingIndex(highlight, steps) {
  requireObject(highlight, "highlight");
  requireKnownFields(highlight, "highlight", highlightProperties);
  const title = requiredExactText(highlight.title, "highlight.title", { max: LIMITS.title });
  const turns = steps.slice(1, -1).map((step) => step.title);
  if (!turns.includes(title)) throw new TypeError(`highlight.title must be the exact title of a step between the first and the last: ${turns.join(", ")}`);
  return steps.findIndex((step) => step.title === title);
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map((step) => step.title), "step titles");
  landingIndex(value.highlight, steps);
  return { ...presentationText(value), steps, highlight: { title: value.highlight.title } };
}

export function render(parameters, { measureText, options }) {
  const landing = parameters.steps.findIndex((step) => step.title === parameters.highlight.title);
  const layout = layoutLStair({ steps: parameters.steps, landing }, measureText, options);
  return { body: React.createElement(LStairBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
