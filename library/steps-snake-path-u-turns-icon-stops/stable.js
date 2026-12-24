import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, GRID_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { SnakeBody, layoutSnake } from "./steps-snake-path-u-turns-icon-stops.jsx";

export const id = "steps-snake-path-u-turns-icon-stops";

export const systemInstruction = `Show a process as numbered steps on a continuous path winding through rows, alternating direction at each turn, each with an icon, a title, and a description: how a product works, a checkout or sign-up flow, a support procedure, or a delivery process.
Give four to nine steps in order. For each give a title of at most 32 characters, an optional description of at most 80 characters, and one registered icon id of at most 64 characters. Make every description specific and informative: use the facts the request gives and your own knowledge to fill in what it leaves out, but never invent numbers, dates, or durations. ${presentationInstruction("that names the process")}
Icons: use a Tabler icon that fits the step (such as tabler:search, tabler:shopping-cart, tabler:credit-card, tabler:truck, tabler:circle-check). When a step is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:stripe, thesvg-color:github-light, thesvg-color:slack).`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: 4,
      maxItems: 9,
      items: {
        type: "object",
        properties: {
          title: { type: "string", maxLength: 32 },
          description: { type: "string", maxLength: 80 },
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
  columns: { ...GRID_STYLE_OPTIONS.columns, default: 3 },
  accent: { type: "color", label: "Accent", optional: true },
};

function validStep(step, index) {
  const field = `steps[${index}]`;
  requireObject(step, field);
  const description = optionalText(step.description, `${field}.description`, { max: 80 });
  return {
    title: requiredText(step.title, `${field}.title`, { max: 32 }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(step.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.steps, "steps", { min: 4, max: 9, noun: "steps" });
  return { ...presentationText(value), steps: value.steps.map(validStep) };
}

export function render({ title, subtext, steps }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSnake(steps, measureText, options, localize);
  return {
    body: React.createElement(SnakeBody, { steps, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
