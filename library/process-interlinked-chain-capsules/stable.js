import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { InterlinkedChainCapsulesBody, layoutInterlinkedChainCapsules } from "./process-interlinked-chain-capsules.jsx";

export const id = "process-interlinked-chain-capsules";

const LIMITS = Object.freeze({ steps: { min: 3, max: 6 }, title: 24, description: 90 });
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const stepProperties = { title: text(LIMITS.title), description: text(LIMITS.description) };

export const systemInstruction = `Show ${LIMITS.steps.min} to ${LIMITS.steps.max} sequential steps as a row of tall capsule-shaped chain links, each interlocked with the next: every link passes over its neighbour at the top and under it at the bottom, so each step visibly locks into the one before and after it. Each link carries its step number on its apex and the step's title and description inside its open centre. Use for step-by-step processes where each step hands off to and depends on the previous one: a customer onboarding hand-off, a hiring pipeline, a release train, a supply chain from sourcing to delivery, or a data pipeline from capture to reporting. Give the steps in their order, each with a distinct title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what happens in that step and what it takes from or hands to its neighbour. Links are equal and schematic: they show order and dependence only, never duration, size or effort. Never invent numbers, dates or results. ${presentationInstruction("that names the process")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: LIMITS.steps.min,
      maxItems: LIMITS.steps.max,
      items: { type: "object", additionalProperties: false, properties: stepProperties, required: Object.keys(stepProperties) },
    },
  },
  required: ["steps"],
};

export const options = Object.fromEntries(["typography", "iconShape", "iconPaint", "iconShell", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validStep(step, index) {
  const field = `steps[${index}]`;
  requireObject(step, field);
  requireKnownFields(step, field, stepProperties);
  return {
    title: requiredText(step.title, `${field}.title`, { max: LIMITS.title }),
    description: requiredText(step.description, `${field}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map((step) => step.title), "Step titles");
  return { ...presentationText(value), steps };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutInterlinkedChainCapsules(parameters, measureText, options);
  return {
    body: React.createElement(InterlinkedChainCapsulesBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
