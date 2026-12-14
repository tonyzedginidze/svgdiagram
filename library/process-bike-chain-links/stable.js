import React from "react";
import {
  DESIGN_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText,
  requireAllOrNone, requireDistinctText, requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { BikeChainBody, layoutBikeChain } from "./process-bike-chain-links.jsx";

export const id = "process-bike-chain-links";

const LIMITS = Object.freeze({ steps: { min: 4, max: 6 }, label: 26, description: 72 });

export const systemInstruction = `Show a sequence of ${LIMITS.steps.min} to ${LIMITS.steps.max} sequential steps as an articulated bicycle chain: circular sprocket nodes weaving in a three-tier S-wave from left to right, joined by concave waisted link plates so each step visibly couples to the next. It suits supply chain fulfillment, incident response, software delivery, manufacturing assembly, or onboarding workflows. Give the steps in process order, each with a distinct label of 1 to ${LIMITS.label} characters naming the step, an optional description of 1 to ${LIMITS.description} characters saying specifically what the step does (supply descriptions for every step or for none), and an icon. Sprockets and link pitches are equal and schematic; they say nothing about volume, effort, or duration. ${NODE_ICON_INSTRUCTION} ${presentationInstruction("that names the process")}`;

const stepProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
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
        required: ["label", "icon"],
      },
    },
  },
  required: ["steps"],
};

export const options = {
  ...Object.fromEntries(["typography", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Chain accent", optional: true },
};

function validStep(step, index) {
  const path = `steps[${index}]`;
  requireObject(step, path);
  requireKnownFields(step, path, stepProperties);
  const description = optionalText(step.description, `${path}.description`, { max: LIMITS.description });
  return {
    label: requiredText(step.label, `${path}.label`, { max: LIMITS.label }),
    ...(description !== undefined ? { description } : {}),
    icon: requiredIcon(step.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map(({ label }) => label), "step labels");
  requireAllOrNone(steps, "description", "Give a description for every step or for none");
  return { ...presentationText(value), steps };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutBikeChain(parameters, measureText, options);
  return { body: React.createElement(BikeChainBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
