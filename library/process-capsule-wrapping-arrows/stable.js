import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { CapsuleWrappingArrowsBody, layoutCapsuleWrappingArrows } from "./process-capsule-wrapping-arrows.jsx";

export const id = "process-capsule-wrapping-arrows";

const LIMITS = Object.freeze({
  steps: { min: 3, max: 6 },
  label: 20,
  description: 52,
});

const stepProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show a sequential process of ${LIMITS.steps.min} to ${LIMITS.steps.max} steps as a row of upright capsules, alternately high and low, each holding its step's icon, label and description, with one thick numbered arrow per step that leaves from behind its capsule's end and arcs over or under to land on the next capsule, so the arrows weave from step to step and the last one hands the work on. Use for handovers between teams or stages: content production, order fulfilment, hiring, incident response, product delivery or customer onboarding.
Give the steps in order from first to last, each with a label of 1 to ${LIMITS.label} characters naming the step, a description of 1 to ${LIMITS.description} characters saying specifically what happens or is handed over there, and an icon: a Tabler icon that fits (such as tabler:clipboard-text, tabler:pencil, tabler:checklist, tabler:palette or tabler:send) or the thesvg-color logo of a named product, company or technology, taking its -light variant when it has one. Step numbers are drawn automatically; never put numbers in labels, and never invent durations, counts or other figures.
${presentationInstruction("that names the process")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: LIMITS.steps.min,
      maxItems: LIMITS.steps.max,
      items: { type: "object", additionalProperties: false, properties: stepProperties, required: ["label", "description", "icon"] },
    },
  },
  required: ["steps"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
};

function validStep(step, index) {
  const field = `steps[${index}]`;
  requireObject(step, field);
  requireKnownFields(step, field, stepProperties);
  return {
    label: requiredText(step.label, `${field}.label`, { max: LIMITS.label }),
    description: requiredText(step.description, `${field}.description`, { max: LIMITS.description }),
    icon: requiredIcon(step.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map((step) => step.label), "step labels");
  return { ...presentationText(value), steps };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutCapsuleWrappingArrows(parameters, measureText, options);
  return {
    body: React.createElement(CapsuleWrappingArrowsBody, { layout, options, steps: parameters.steps }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
