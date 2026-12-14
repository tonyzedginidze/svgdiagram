import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { FoldedLeafletBody, layoutFoldedLeaflet } from "./steps-folded-leaflet-rising-panels.jsx";

export const id = "steps-folded-leaflet-rising-panels";

const LIMITS = Object.freeze({ steps: { min: 3, max: 5 }, title: 28, description: 80 });

export const systemInstruction = `Show ${LIMITS.steps.min} to ${LIMITS.steps.max} ordered steps as one folded paper leaflet climbing from left to right: each step is a panel of the sheet, joined to the next by a fold, with the step's icon and title on a folded-over band, its number on a tab above it and its description on the panel. Use for steps that build on each other: a customer onboarding plan, a hiring process, a product launch sequence, a learning path, a migration plan.
Give the steps from the first (left, lowest) to the last (right, highest), each with an icon, a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what that step involves. Equal rises show order only, never duration, effort or progress amounts; never invent numbers or dates.
Icons: use a Tabler icon that fits the step (such as tabler:calendar-event, tabler:users, tabler:checklist, tabler:rocket, tabler:school). When a step is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:slack, thesvg-color:github-light).
${presentationInstruction("that names the process")}`;

const stepProperties = {
  icon: { type: "string", minLength: 1, maxLength: 64 },
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: { type: "array", minItems: LIMITS.steps.min, maxItems: LIMITS.steps.max, items: { type: "object", additionalProperties: false, properties: stepProperties, required: ["icon", "title", "description"] } },
  },
  required: ["steps"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validStep(step, index) {
  const path = `steps[${index}]`;
  requireKnownFields(step, path, stepProperties);
  return {
    icon: requiredIcon(step.icon, `${path}.icon`),
    title: requiredText(step.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(step.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map((step) => step.title), "step titles");
  return { ...presentationText(value), steps };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutFoldedLeaflet(parameters, measureText, options);
  return { body: React.createElement(FoldedLeafletBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
