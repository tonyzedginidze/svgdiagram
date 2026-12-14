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
import { TwistedHelixArrowBody, layoutTwistedHelixArrow } from "./process-twisted-helix-arrow.jsx";

export const id = "process-twisted-helix-arrow";

const LIMITS = Object.freeze({
  steps: [4, 6],
  label: 22,
  description: 78,
});

export const systemInstruction = `Show a sequential process of ${LIMITS.steps[0]}–${LIMITS.steps[1]} steps as overlapping helical ribbon turns twisting from left to right and launching into an angled upward final arrow, with alternating stage numerals and icons on the ribbon lobes and alternating captions above and below. It suits product delivery workflows, customer onboarding journeys, growth playbooks, and phased transformation processes.
steps holds ${LIMITS.steps[0]}–${LIMITS.steps[1]} ordered steps from first to last. Each step has label (short 1–3 word heading, up to ${LIMITS.label} characters), description (concise explanation, up to ${LIMITS.description} characters), and icon (a fitting Tabler icon such as tabler:compass, tabler:route, tabler:settings, tabler:shield-check, tabler:bulb, or tabler:rocket). Step numbers (01, 02, ...) derive automatically; do not prefix labels with numbers. Never invent numbers, dates, or metrics. ${presentationInstruction("that names the process or workflow")}`;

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
  requireDistinctText(steps.map((s) => s.label), "steps.label");
  return {
    ...presentationText(value),
    steps,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutTwistedHelixArrow(parameters, measureText, renderOptions);
  return {
    body: React.createElement(TwistedHelixArrowBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
