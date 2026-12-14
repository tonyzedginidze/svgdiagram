import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { FoldedSpineBody, layoutFoldedSpine } from "./process-folded-chevron-spine.jsx";

export const id = "process-folded-chevron-spine";

const LIMITS = Object.freeze({
  minSteps: 4,
  maxSteps: 8,
  title: 26,
  description: 96,
});

const stepProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction =
  "Show an even-numbered sequence of four, six, or eight workflow steps or operational phases arranged in two symmetrical " +
  "columns of folded chevron wings meeting along a central vertical spine. Steps read top to bottom down the left column, " +
  "then top to bottom down the right column, with bold step numbers on each angled inner fold. " +
  `Give ${LIMITS.minSteps}, 6, or ${LIMITS.maxSteps} steps (must be an even count), each with a distinct title ` +
  `(1–${LIMITS.title} characters), a specific, informative description (1–${LIMITS.description} characters), and a supported icon. ` +
  "Preserve the supplied order of steps and never invent metrics, dates or extra steps to pad an odd list. " +
  "Icons: use a fitting Tabler icon such as tabler:bulb, tabler:sitemap, tabler:code, tabler:checklist, tabler:rocket or tabler:chart-line, " +
  "or a supported thesvg-color logo (-light variant when available) for a named product, company or technology. " +
  presentationInstruction("that names the process or workflow");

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
        required: ["title", "description", "icon"],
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
  requireKnownFields(step, field, stepProperties);
  return {
    title: requiredText(step.title, `${field}.title`, { max: LIMITS.title }),
    description: requiredText(step.description, `${field}.description`, { max: LIMITS.description }),
    icon: requiredIcon(step.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", {
    min: LIMITS.minSteps,
    max: LIMITS.maxSteps,
    noun: "steps",
  }).map(validStep);
  if (steps.length % 2 !== 0) {
    throw new TypeError(`steps must contain an even number of steps (4, 6, or 8) for the symmetrical spine; got ${steps.length}`);
  }
  requireDistinctText(steps.map((step) => step.title), "Step titles");
  return { ...presentationText(value), steps };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutFoldedSpine(parameters, measureText);
  return {
    body: React.createElement(FoldedSpineBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
