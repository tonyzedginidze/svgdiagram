import React from "react";
import {
  DESIGN_STYLE_OPTIONS, GRID_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { CardGridBody, layoutCardGrid } from "./steps-card-grid-numbered-icons.jsx";

export const id = "steps-card-grid-numbered-icons";

export const systemInstruction = `Show a process as a grid of numbered step cards read row by row, each with an icon, a title, and a short explanation: a getting-started guide, a working method, a service delivery process, or how to prepare for something.
Give three to nine steps in order. For each give a title of 1 to 36 characters, an optional description of 1 to 110 characters, and one icon id of at most 64 characters; give descriptions for every step or for none. Make every description specific and informative: use the facts the request gives and your own knowledge to fill in what it leaves out, but never invent numbers, dates, or durations. ${presentationInstruction("that names the process")}
Icons: use a Tabler icon that fits the step (such as tabler:user-plus, tabler:settings, tabler:plug-connected, tabler:chart-bar, tabler:rocket). When a step is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:stripe, thesvg-color:github-light, thesvg-color:slack).`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: 3,
      maxItems: 9,
      items: {
        type: "object",
        properties: {
          title: { type: "string", minLength: 1, maxLength: 36 },
          description: { type: "string", minLength: 1, maxLength: 110 },
          icon: { type: "string", minLength: 1, maxLength: 64 },
        },
        required: ["title", "icon"],
      },
    },
  },
  required: ["steps"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...GRID_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validStep(step, index) {
  const field = `steps[${index}]`;
  requireObject(step, field);
  const description = optionalText(step.description, `${field}.description`, { max: 110 });
  return {
    title: requiredText(step.title, `${field}.title`, { max: 36 }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(step.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.steps, "steps", { min: 3, max: 9, noun: "steps" });
  const steps = value.steps.map(validStep);
  requireAllOrNone(steps, "description", "Give a description for every step or for none");
  return { ...presentationText(value), steps };
}

export function render({ title, subtext, steps }, { measureText, options }) {
  const layout = layoutCardGrid(steps, measureText, options);
  return {
    body: React.createElement(CardGridBody, { steps, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
