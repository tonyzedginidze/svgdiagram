import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { FloatingIceFloesBody, layoutFloatingIceFloes } from "./steps-floating-ice-floes.jsx";

export const id = "steps-floating-ice-floes";

const LIMITS = Object.freeze({ steps: { min: 3, max: 5 }, title: 22, description: 84 });

export const systemInstruction = `Show ${LIMITS.steps.min} to ${LIMITS.steps.max} ordered steps as faceted 3D ice floes stepping across calm arctic water from left to right: each floe carries an icon badge on its snowy top shelf, its step number (01 to 05) on the front ice cliff, a darker submerged keel beneath the wavy waterline, and its aligned title and description below in the water band. Use for a sequential process or phased roadmap across any subject: a cloud migration, a product launch, a customer onboarding journey, an incident recovery plan, or a market rollout.
Give the steps in execution order, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what happens in that step, and one icon id: a Tabler icon that fits (such as tabler:search, tabler:flask, tabler:arrows-exchange, tabler:shield-check, tabler:rocket) or the thesvg-color logo of a named product, taking its -light variant when it has one. Floe heights are schematic and show order only, never duration or quantity; never invent numbers or dates.
${presentationInstruction("that names the sequential process or roadmap")}`;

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
      items: { type: "object", additionalProperties: false, properties: stepProperties, required: ["title", "description", "icon"] },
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

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFloatingIceFloes(parameters, measureText, options, localize);
  return { body: React.createElement(FloatingIceFloesBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
