import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalPresentationText, presentationInstruction, presentationText, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { RailStepsBody, layoutRailSteps } from "./steps-left-rail-numbered-icon-cards.jsx";

export const id = "steps-left-rail-numbered-icon-cards";

export const systemInstruction = `Show a process as numbered steps down a vertical rail, one card per step with an icon, a title, and a description: setup instructions, an onboarding checklist, an incident procedure, or how a service works.
Give three to seven steps in order. For each give a short title of a few words, an optional description of one or two sentences, and one icon id. Make every description specific and informative: use the facts the request gives and your own knowledge to fill in what it leaves out, but never invent numbers, dates, or durations. ${presentationInstruction("that names the process")}
Icons: use a Tabler icon that fits the step (such as tabler:download, tabler:settings, tabler:key, tabler:users, tabler:rocket). When a step is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:docker, thesvg-color:github-light, thesvg-color:slack).`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: 3,
      maxItems: 7,
      items: {
        type: "object",
        properties: {
          title: { type: "string", maxLength: 40 },
          description: { type: "string", maxLength: 120 },
          icon: { type: "string", maxLength: 64 },
        },
        required: ["title", "icon"],
      },
    },
  },
  required: ["steps"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validStep(step, index) {
  const field = `steps[${index}]`;
  requireObject(step, field);
  const description = optionalPresentationText(step.description, `${field}.description`, { max: 120 });
  return {
    title: requiredText(step.title, `${field}.title`, { max: 40 }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(step.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.steps, "steps", { min: 3, max: 7, noun: "steps" });
  return { ...presentationText(value), steps: value.steps.map(validStep) };
}

export function render({ title, subtext, steps }, { measureText, options }) {
  const layout = layoutRailSteps(steps, measureText, options);
  return {
    body: React.createElement(RailStepsBody, { steps, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
