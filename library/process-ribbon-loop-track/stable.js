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
import { RibbonLoopTrackBody, layoutRibbonLoopTrack } from "./process-ribbon-loop-track.jsx";

export const id = "process-ribbon-loop-track";

const LIMITS = Object.freeze({
  minSteps: 3,
  maxSteps: 5,
  label: 22,
  description: 96,
});

const stepProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction =
  "Show three to five sequential stages along a continuous horizontal ribbon that curls upward into circular loop-de-loops, " +
  "with a centered icon inside each loop and an aligned callout card below the baseline. " +
  `Give ${LIMITS.minSteps} to ${LIMITS.maxSteps} steps in left-to-right sequence order, each with a distinct label ` +
  `(1–${LIMITS.label} characters), a specific, informative description (1–${LIMITS.description} characters), and a supported icon. ` +
  "Preserve the supplied step order and wording; never invent metrics or dates. " +
  "Icons: use a fitting Tabler icon such as tabler:magnet, tabler:bolt, tabler:heart, tabler:trending-up, tabler:users or tabler:shopping-cart, " +
  "or a supported thesvg-color logo (-light variant when available) for a named product, company or technology. " +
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
  const layout = layoutRibbonLoopTrack(parameters, measureText);
  return {
    body: React.createElement(RibbonLoopTrackBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
