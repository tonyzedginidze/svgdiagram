import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { LineStepsBody, layoutLineSteps } from "./steps-line-numbered-markers-icon-captions.jsx";

export const id = "steps-line-numbered-markers-icon-captions";

export const systemInstruction = `Show a process as numbered steps on one horizontal line read left to right, each with an icon, a title, and a description: how a product works, a checkout or sign-up flow, a support procedure, or a delivery process.
Give three to six steps in order. For each give a title of at most 32 characters, an optional description of at most 90 characters, and one registered icon id of at most 64 characters. Make every description specific and informative: use the facts the request gives and your own knowledge to fill in what it leaves out, but never invent numbers, dates, or durations. ${presentationInstruction("that names the process")}
Icons: use a Tabler icon that fits the step (such as tabler:search, tabler:shopping-cart, tabler:credit-card, tabler:truck, tabler:circle-check). When a step is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:stripe, thesvg-color:github-light, thesvg-color:slack).`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: 3,
      maxItems: 6,
      items: {
        type: "object",
        properties: {
          title: { type: "string", maxLength: 32 },
          description: { type: "string", maxLength: 90 },
          icon: { type: "string", maxLength: 64 },
        },
        required: ["title", "icon"],
      },
    },
  },
  required: ["steps"],
};

export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => name !== "cardFill")),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validStep(step, index) {
  const field = `steps[${index}]`;
  requireObject(step, field);
  const description = optionalText(step.description, `${field}.description`, { max: 90 });
  return {
    title: requiredText(step.title, `${field}.title`, { max: 32 }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(step.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.steps, "steps", { min: 3, max: 6, noun: "steps" });
  return { ...presentationText(value), steps: value.steps.map(validStep) };
}

export function render({ title, subtext, steps }, { measureText, options }) {
  const layout = layoutLineSteps(steps, measureText, options);
  return {
    body: React.createElement(LineStepsBody, { steps, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
