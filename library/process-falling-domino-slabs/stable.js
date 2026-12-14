import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { DominoProcessBody, layoutDominoProcess } from "./process-falling-domino-slabs.jsx";

export const id = "process-falling-domino-slabs";

const LIMITS = Object.freeze({ steps: { min: 3, max: 6 }, title: 24, description: 80 });

export const systemInstruction = `Show ${LIMITS.steps.min} to ${LIMITS.steps.max} sequential steps as 3D rounded domino slabs standing on a shared horizontal ground rail and tipping progressively rightward from upright to steeply angled, each slab carrying an icon badge, a center divider, and its zero-padded step number above an aligned title and description column. Use for domino-effect business cascades, operational bottleneck chains, incident propagation paths, onboarding-to-retention sequences, or phased momentum plans where each step triggers the next.
Give the steps in causal or sequential order from first (upright) to last (most tilted). Each step has a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters explaining specifically what happens at that step, and one icon id: a Tabler icon that fits (such as tabler:rocket, tabler:clock, tabler:users, tabler:trending-up, tabler:target, tabler:shield-check) or the thesvg-color logo of a named product, taking its -light variant when it has one. Tilt angles show sequential momentum only and carry no quantitative size; never invent numbers, percentages, or dates.
${presentationInstruction("that names the sequential cascade or process")}`;

const stepProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: LIMITS.steps.min,
      maxItems: LIMITS.steps.max,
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

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validStep(step, index) {
  const path = `steps[${index}]`;
  requireObject(step, path);
  requireKnownFields(step, path, stepProperties);
  return {
    title: requiredText(step.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(step.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(step.icon, `${path}.icon`),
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
  const layout = layoutDominoProcess(parameters, measureText, options);
  return { body: React.createElement(DominoProcessBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
