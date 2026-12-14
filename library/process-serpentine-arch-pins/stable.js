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
import { SerpentineArchPinsBody, layoutSerpentineArchPins } from "./process-serpentine-arch-pins.jsx";

export const id = "process-serpentine-arch-pins";

const LIMITS = Object.freeze({
  minSteps: 3,
  maxSteps: 5,
  label: 20,
  description: 92,
});

const stepProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction =
  "Show three to five sequential stages along a continuous sinusoidal serpentine of alternating upper and lower semicircular donut arches, " +
  "where each arch's inner semicircular icon cap sprouts a filleted vertical pin stem through a quiet neutral counter-arch to its title chip, " +
  "while a concise description card sits opposite the pin. " +
  `Give ${LIMITS.minSteps} to ${LIMITS.maxSteps} steps in left-to-right order, each with a distinct short label ` +
  `(1–${LIMITS.label} characters), a specific, informative description (1–${LIMITS.description} characters), and a supported single-color Tabler icon. ` +
  "Preserve the supplied step order and wording; never invent metrics or dates. " +
  "Icons: use a fitting Tabler icon such as tabler:bulb, tabler:pencil, tabler:settings, tabler:shield-check, tabler:chart-bar or tabler:rocket. " +
  presentationInstruction("that names the sequential process or lifecycle");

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
  const layout = layoutSerpentineArchPins(parameters, measureText);
  return {
    body: React.createElement(SerpentineArchPinsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
