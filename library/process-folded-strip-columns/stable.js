import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { FoldedStripColumnsBody, layoutFoldedStripColumns } from "./process-folded-strip-columns.jsx";

export const id = "process-folded-strip-columns";

const LIMITS = Object.freeze({
  steps: { min: 4, max: 7 },
  title: 24,
  description: 72,
});

const stepProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show ${LIMITS.steps.min} to ${LIMITS.steps.max} sequential steps as a standing folding screen: one board per step, the boards folding alternately toward and away from the viewer, with a coloured strip wrapped across every fold at the same height carrying each step's number and title, the step's icon on the board above the strip and its description below it. Use for processes, phased rollouts, onboarding sequences, project methodologies, sales or hiring pipelines and any ordered series of stages read left to right.
Give the steps in order, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what happens in that step, using the request's facts and your own knowledge, and an icon: a Tabler icon that fits (such as tabler:search, tabler:bulb, tabler:pencil, tabler:code, tabler:rocket or tabler:chart-line) or the thesvg-color logo of a named product, company or technology, taking its -light variant when it has one. Step numbers are drawn from the order; never put them in titles. Never invent figures or dates the request does not give.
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
      items: { type: "object", additionalProperties: false, properties: stepProperties, required: ["title", "description", "icon"] },
    },
  },
  required: ["steps"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  colors: { ...DESIGN_STYLE_OPTIONS.colors, default: "palette" },
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function validStep(step, index) {
  const field = `steps[${index}]`;
  requireObject(step, field);
  requireKnownFields(step, field, stepProperties);
  return {
    title: requiredText(step.title, `${field}.title`, { max: LIMITS.title }),
    description: requiredText(step.description, `${field}.description`, { max: LIMITS.description }),
    icon: requiredIcon(step.icon, `${field}.icon`),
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
  const layout = layoutFoldedStripColumns(parameters, measureText, options);
  return {
    body: React.createElement(FoldedStripColumnsBody, { layout, steps: parameters.steps, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
