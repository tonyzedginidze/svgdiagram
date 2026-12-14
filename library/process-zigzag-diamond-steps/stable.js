import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { ZigzagDiamondBody, layoutZigzagDiamond } from "./process-zigzag-diamond-steps.jsx";

export const id = "process-zigzag-diamond-steps";

const LIMITS = Object.freeze({ minSteps: 4, maxSteps: 6, title: 20, description: 54 });

export const systemInstruction = `Show ${LIMITS.minSteps} to ${LIMITS.maxSteps} sequential process stages as an alternating zigzag chain of interlocking 3D beveled diamonds culminating in a bold 45-degree terminal arrow capstone: each diamond locks into the next along a 45-degree diagonal seam and carries its circular icon badge, step numeral, title, and concise description inside the tile. Use for sales workflows, product delivery lifecycles, onboarding sequences, or rollout stages that advance step by step toward a final outcome.
Give ${LIMITS.minSteps} to ${LIMITS.maxSteps} steps in exact sequential order from first stage to final outcome. Each step has a distinct title of 1 to ${LIMITS.title} characters, a concise description of 1 to ${LIMITS.description} characters stating specifically what happens at that stage, and one icon id: a Tabler icon that fits (such as tabler:search, tabler:bulb, tabler:users, tabler:settings, tabler:chart-bar, tabler:trophy) or the thesvg-color logo of a named product, taking its -light variant when it has one. Diamond sizes are schematic and carry no duration or numeric weight; never invent numbers, percentages, or dates.
${presentationInstruction("that names the sequential workflow")}`;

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
    icon: requiredIcon(step.icon, `${path}.icon`),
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
  const layout = layoutZigzagDiamond(parameters, measureText, options);
  return { body: React.createElement(ZigzagDiamondBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
