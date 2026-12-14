import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { InterlockedChainBody, layoutInterlockedChain } from "./process-interlocked-chain-steps.jsx";

export const id = "process-interlocked-chain-steps";

const LIMITS = Object.freeze({ minSteps: 4, maxSteps: 7, title: 22, description: 64 });

export const systemInstruction = `Show ${LIMITS.minSteps} to ${LIMITS.maxSteps} tightly coupled sequential stages as a taut horizontal chain of interlocking 3D tubular stadium links with alternating above-and-below numbered callouts: odd-numbered stages (1, 3, 5, 7) sit on narrow horizontal links with callouts above, and even-numbered stages (2, 4, 6) sit on tall open-face links with centered numbered badges inside the link aperture and callouts below. Use for order-to-cash workflows, supply chains, deployment pipelines, or dependent handoff sequences.
Give ${LIMITS.minSteps} to ${LIMITS.maxSteps} steps in exact sequential order from first stage to last. Each step has a distinct title of 1 to ${LIMITS.title} characters and a concise description of 1 to ${LIMITS.description} characters stating specifically what that handoff accomplishes. Equal link sizes are schematic and carry no duration or numeric weight; never invent numbers, percentages, or dates.
${presentationInstruction("that names the sequential chain workflow")}`;

const stepProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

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
        required: ["title", "description"],
      },
    },
  },
  required: ["steps"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validStep(step, index) {
  const path = `steps[${index}]`;
  requireObject(step, path);
  requireKnownFields(step, path, stepProperties);
  return {
    title: requiredText(step.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(step.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { min: LIMITS.minSteps, max: LIMITS.maxSteps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map((step) => step.title), "step titles");
  return { ...presentationText(value), steps };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutInterlockedChain(parameters, measureText, options);
  return { body: React.createElement(InterlockedChainBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
