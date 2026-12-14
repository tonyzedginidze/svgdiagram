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
import { AlternatingCrescentWaveBody, layoutAlternatingCrescentWave } from "./process-alternating-crescent-wave.jsx";

export const id = "process-alternating-crescent-wave";

const LIMITS = Object.freeze({
  minSteps: 3,
  maxSteps: 5,
  label: 24,
  description: 100,
});

const stepProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction =
  "Show three to five sequential stages as alternating lower and upper crescent-lune arches linked tangentially in a horizontal sinusoidal wave, " +
  "each framing a bold step index inside an eccentric circular medallion, an icon badge in the crescent belly, and an alternating top/bottom callout card. " +
  `Give ${LIMITS.minSteps} to ${LIMITS.maxSteps} steps in left-to-right order, each with a distinct label ` +
  `(1–${LIMITS.label} characters), a specific, informative description (1–${LIMITS.description} characters), and a supported icon. ` +
  "Preserve the supplied step order and wording; never invent metrics or dates. " +
  "Icons: use a fitting Tabler icon such as tabler:bulb, tabler:layers-subtract, tabler:chart-line, tabler:rocket, tabler:search or tabler:target, " +
  "or a supported thesvg-color logo (-light variant when available) for a named product, company or technology. " +
  presentationInstruction("that names the sequential process or stage flow");

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: LIMITS.minSteps,
      maxItems: LIMITS.maxSteps,
      items: {
        type: "object",
        additionalProperties: false,
        properties: stepProperties,
        required: ["label", "description", "icon"],
      },
    },
  },
  required: ["steps"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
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
  const steps = requireList(value.steps, "steps", {
    min: LIMITS.minSteps,
    max: LIMITS.maxSteps,
    noun: "steps",
  }).map(validStep);
  requireDistinctText(steps.map((s) => s.label), "Step labels");
  return { ...presentationText(value), steps };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutAlternatingCrescentWave(parameters, measureText);
  return {
    body: React.createElement(AlternatingCrescentWaveBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
