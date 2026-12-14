import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalTimeLabel, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText,
  requireKnownFields, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { ZigzagFoldedArrowBody, layoutZigzagFoldedArrow } from "./steps-zigzag-folded-arrow.jsx";

export const id = "steps-zigzag-folded-arrow";

const LIMITS = Object.freeze({
  steps: { min: 3, max: 6 },
  label: 24,
  description: 64,
  date: 12,
});

const stepProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  date: {
    type: "string",
    minLength: 1,
    maxLength: LIMITS.date,
    description: "When the step happens, as written in the request, such as Q2 2027 or Month 3. Supply for every step or for none.",
  },
};

export const systemInstruction = `Show ${LIMITS.steps.min} to ${LIMITS.steps.max} steps that climb toward a goal as one paper ribbon folded in a zigzag: each step is a rising panel that folds back at a numbered peak, every peak higher than the last, and the last panel ends in an arrowhead; each step's label and description sit beside its own fold. Use for growth plans, paths to a target, learning programmes, career ladders, rollout phases or any ordered progression that builds toward an outcome.
Give the steps in order from the first to the last, each with a label of 1 to ${LIMITS.label} characters and a description of 1 to ${LIMITS.description} characters saying specifically what happens in that step. Only when the request supplies a time for every step, give each step its date of 1 to ${LIMITS.date} characters (such as Q2 2027, Month 3 or Week 1), set along its panel; never invent dates, and give them for every step or for none.
${presentationInstruction("that names the progression or its goal")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: LIMITS.steps.min,
      maxItems: LIMITS.steps.max,
      items: { type: "object", additionalProperties: false, properties: stepProperties, required: ["label", "description"] },
    },
  },
  required: ["steps"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function validStep(step, index) {
  const field = `steps[${index}]`;
  requireObject(step, field);
  requireKnownFields(step, field, stepProperties);
  const date = optionalTimeLabel(step.date, `${field}.date`, { max: LIMITS.date });
  return {
    label: requiredText(step.label, `${field}.label`, { max: LIMITS.label }),
    description: requiredText(step.description, `${field}.description`, { max: LIMITS.description }),
    ...(date !== undefined && { date }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map((step) => step.label), "step labels");
  requireAllOrNone(steps, "date", "steps[].date must be supplied for every step or for none");
  return { ...presentationText(value), steps };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutZigzagFoldedArrow(parameters, measureText, options);
  return {
    body: React.createElement(ZigzagFoldedArrowBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
