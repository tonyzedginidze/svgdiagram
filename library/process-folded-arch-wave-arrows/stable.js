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
import { FoldedArchWaveArrowsBody, layoutFoldedArchWaveArrows } from "./process-folded-arch-wave-arrows.jsx";

export const id = "process-folded-arch-wave-arrows";

const LIMITS = Object.freeze({
  steps: [4, 5],
  stepLabel: 20,
  endpointTitle: 24,
  endpointDescription: 104,
});

export const systemInstruction = `Show a 4–5 stage workflow as alternating up-and-down 3D-folded curved ribbon arrows forming a continuous sine wave, with step labels at each crest/trough and start/outcome summary cards on the left and right. It suits experimentation loops, product delivery cycles, customer journeys, and rhythmic handoff processes.
left is an object framing the starting context or input on the left: title (up to ${LIMITS.endpointTitle} characters) and description (up to ${LIMITS.endpointDescription} characters).
right is an object framing the resulting outcome on the right: title (up to ${LIMITS.endpointTitle} characters) and description (up to ${LIMITS.endpointDescription} characters).
steps holds ${LIMITS.steps[0]}–${LIMITS.steps[1]} ordered stages from left to right. Each step has label (short 1–3 word heading above upper crests and below lower troughs, up to ${LIMITS.stepLabel} characters) and icon (a fitting Tabler icon such as tabler:bulb, tabler:briefcase, tabler:users-group, tabler:search, or tabler:rocket). Step numbers (01, 02, ...) derive automatically; do not prefix labels with numbers. Never invent metrics, dates, or percentages. ${presentationInstruction("that names the process or workflow")}`;

const endpointSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string", minLength: 1, maxLength: LIMITS.endpointTitle },
    description: { type: "string", minLength: 1, maxLength: LIMITS.endpointDescription },
  },
  required: ["title", "description"],
};

const stepSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.stepLabel },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["label", "icon"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    left: endpointSchema,
    right: endpointSchema,
    steps: {
      type: "array",
      minItems: LIMITS.steps[0],
      maxItems: LIMITS.steps[1],
      items: stepSchema,
    },
  },
  required: ["left", "right", "steps"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);

  requireObject(value.left, "left");
  requireKnownFields(value.left, "left", endpointSchema.properties);
  const left = {
    title: requiredText(value.left.title, "left.title", { max: LIMITS.endpointTitle }),
    description: requiredText(value.left.description, "left.description", { max: LIMITS.endpointDescription }),
  };

  requireObject(value.right, "right");
  requireKnownFields(value.right, "right", endpointSchema.properties);
  const right = {
    title: requiredText(value.right.title, "right.title", { max: LIMITS.endpointTitle }),
    description: requiredText(value.right.description, "right.description", { max: LIMITS.endpointDescription }),
  };

  const rawSteps = requireList(value.steps, "steps", {
    min: LIMITS.steps[0],
    max: LIMITS.steps[1],
    noun: "wave process steps",
  });
  const steps = rawSteps.map((step, index) => {
    const field = `steps[${index}]`;
    requireObject(step, field);
    requireKnownFields(step, field, stepSchema.properties);
    return {
      label: requiredText(step.label, `${field}.label`, { max: LIMITS.stepLabel }),
      icon: requiredIcon(step.icon, `${field}.icon`),
    };
  });
  requireDistinctText(steps.map((step) => step.label), "steps.label");

  return {
    ...presentationText(value),
    left,
    right,
    steps,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutFoldedArchWaveArrows(parameters, measureText, renderOptions);
  return {
    body: React.createElement(FoldedArchWaveArrowsBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
