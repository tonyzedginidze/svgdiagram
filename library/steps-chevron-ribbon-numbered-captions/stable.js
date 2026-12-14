import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { ChevronRibbonBody, layoutChevrons } from "./steps-chevron-ribbon-numbered-captions.jsx";

export const id = "steps-chevron-ribbon-numbered-captions";

export const systemInstruction = `Show a process as a ribbon of numbered chevrons read left to right, with a short caption under each: sequential steps or phases such as a sales process, a delivery method, a hiring pipeline, or an onboarding plan.
Give three to six steps in order. For each give a short title of 1–32 characters and an optional one-sentence description of 1–90 characters; give descriptions for every step or for none. Make every description specific and informative: use the facts the request gives and your own knowledge to fill in what it leaves out, but never invent numbers, dates, or durations. ${presentationInstruction("that names the process")}`;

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
        },
        required: ["title"],
      },
    },
  },
  required: ["steps"],
};

export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !["cardFill", "iconShape", "iconSize", "iconPaint", "iconShell"].includes(name))),
  accent: { type: "color", label: "Accent", optional: true },
};

function validStep(step, index) {
  const field = `steps[${index}]`;
  requireObject(step, field);
  const description = optionalText(step.description, `${field}.description`, { max: 90 });
  return { title: requiredText(step.title, `${field}.title`, { max: 32 }), ...(description !== undefined && { description }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.steps, "steps", { min: 3, max: 6, noun: "steps" });
  const steps = value.steps.map(validStep);
  requireAllOrNone(steps, "description", "Give a description for every step or for none");
  return { ...presentationText(value), steps };
}

export function render({ title, subtext, steps }, { measureText, options }) {
  const layout = layoutChevrons(steps, measureText, options);
  return {
    body: React.createElement(ChevronRibbonBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
