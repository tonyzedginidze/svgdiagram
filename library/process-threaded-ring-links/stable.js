import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { ThreadedRingLinksBody, layoutThreadedRingLinks } from "./process-threaded-ring-links.jsx";

export const id = "process-threaded-ring-links";

const LIMITS = Object.freeze({
  steps: [3, 6],
  label: 22,
  description: 84,
});

export const systemInstruction = `Show a sequential process of ${LIMITS.steps[0]}–${LIMITS.steps[1]} tightly linked stages as a horizontal chain of interlocking rings, where each ring's neck threads through the next ring to show direct handoff. It suits onboarding workflows, product lifecycles, delivery pipelines, hiring stages, and operational sequences.
steps holds ${LIMITS.steps[0]}–${LIMITS.steps[1]} ordered stages from left to right. Each step has label (short 1–3 word stage heading, up to ${LIMITS.label} characters), description (concise explanation of what happens in this stage, up to ${LIMITS.description} characters), and icon (a fitting Tabler icon such as tabler:flag, tabler:search, tabler:settings, tabler:users-group, or tabler:trending-up, or a thesvg-color logo for a named product or company). Step numbers (01, 02, ...) derive automatically from left to right; do not prefix labels with numbers. Never invent metrics, dates, or percentages. ${presentationInstruction("that names the process")}`;

const stepSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.label },
    description: { type: "string", minLength: 1, maxLength: LIMITS.description },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["label", "description", "icon"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: LIMITS.steps[0],
      maxItems: LIMITS.steps[1],
      items: stepSchema,
    },
  },
  required: ["steps"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rawSteps = requireList(value.steps, "steps", {
    min: LIMITS.steps[0],
    max: LIMITS.steps[1],
    noun: "process steps",
  });
  const steps = rawSteps.map((step, index) => {
    const field = `steps[${index}]`;
    requireObject(step, field);
    requireKnownFields(step, field, stepSchema.properties);
    return {
      label: requiredText(step.label, `${field}.label`, { max: LIMITS.label }),
      description: requiredText(step.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(step.icon, `${field}.icon`),
    };
  });
  requireDistinctText(steps.map((step) => step.label), "steps.label");
  return {
    ...presentationText(value),
    steps,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutThreadedRingLinks(parameters, measureText, renderOptions);
  return {
    body: React.createElement(ThreadedRingLinksBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
