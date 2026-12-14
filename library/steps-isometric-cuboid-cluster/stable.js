import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { CuboidRidgeBody, layoutCuboidRidge } from "./steps-isometric-cuboid-cluster.jsx";

export const id = "steps-isometric-cuboid-cluster";

const LIMITS = Object.freeze({ steps: { min: 3, max: 6 }, title: 24, description: 64 });

export const systemInstruction = `Show ${LIMITS.steps.min} to ${LIMITS.steps.max} ordered steps as a winding isometric stair of solid cuboids on one shared grid: step 1 stands at the front, and each next step sits one cell farther back, alternately back-left and back-right, sharing a full side with the step before and one course higher, resting on a column of neutral blocks, one for each earlier step. Steps 1, 3 and 5 are labelled on the right, steps 2, 4 and 6 on the left, each with its number, title and description and a level leader to the block. Use for stages that each build on the ones before: a go-to-market expansion, a customer-success or data maturity path, a skills ladder, a platform rollout.
Give ${LIMITS.steps.min} to ${LIMITS.steps.max} steps ordered from the first (lowest) to the last (highest), each with a distinct title of 1 to ${LIMITS.title} characters and a one-line description of 1 to ${LIMITS.description} characters saying what that stage achieves. Equal rises show order only, never duration, effort or quantities; never invent numbers, percentages or dates.
${presentationInstruction("that names the progression")}`;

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

export const options = {
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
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
  const layout = layoutCuboidRidge({ steps: parameters.steps }, measureText, options);
  return { body: React.createElement(CuboidRidgeBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
