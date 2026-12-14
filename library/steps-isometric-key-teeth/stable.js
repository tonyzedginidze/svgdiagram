import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { KeyTeethBody, layoutKeyTeeth } from "./steps-isometric-key-teeth.jsx";

export const id = "steps-isometric-key-teeth";

const LIMITS = Object.freeze({ steps: { min: 3, max: 6 }, title: 24, description: 80, goal: 40 });

export const systemInstruction = `Show ${LIMITS.steps.min} to ${LIMITS.steps.max} steps that together unlock one goal as an isometric key: its blade carries one solid tooth per step, rising like a staircase from the tip to the round bow that holds the goal, each tooth numbered with its icon on top and a leader to its title and description. Use for the keys to success, unlocking a goal step by step, adoption or readiness paths, certification tracks, and any sequence that ends in one outcome.
Give the goal as 1 to ${LIMITS.goal} characters naming the outcome the steps unlock. Give the steps from the first (at the tip) to the last (beside the bow), each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what that step does, and one icon id: a Tabler icon that fits (such as tabler:target, tabler:users, tabler:chart-bar, tabler:shield-check, tabler:rocket) or the thesvg-color logo of a named product, taking its -light variant when it has one. Equal teeth show order only, never size, effort or time; never invent numbers or dates.
${presentationInstruction("that names the goal being unlocked")}`;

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
    goal: { type: "string", minLength: 1, maxLength: LIMITS.goal },
    steps: { type: "array", minItems: LIMITS.steps.min, maxItems: LIMITS.steps.max, items: { type: "object", additionalProperties: false, properties: stepProperties, required: ["title", "description", "icon"] } },
  },
  required: ["goal", "steps"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validStep(step, index) {
  const path = `steps[${index}]`;
  requireKnownFields(step, path, stepProperties);
  return {
    title: requiredText(step.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(step.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(step.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map((step) => step.title), "step titles");
  return { ...presentationText(value), goal: requiredText(value.goal, "goal", { max: LIMITS.goal }), steps };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutKeyTeeth(parameters, measureText, options);
  return { body: React.createElement(KeyTeethBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
