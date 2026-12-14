import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { StaircaseBody, layoutStaircase } from "./steps-ascending-staircase-icon-captions.jsx";

export const id = "steps-ascending-staircase-icon-captions";

export const systemInstruction = `Show stages that build on each other as an ascending staircase, one block per stage rising from left to right, with an icon, a title, and a description on each: a maturity model, a career ladder, a growth plan, levels of adoption, or skills from beginner to expert.
Give three to six stages from the lowest to the highest. For each give a title of 1 to 32 characters, an optional description of 1 to 80 characters, and one icon id of at most 64 characters; give descriptions for every stage or for none. Make every description specific and informative: use the facts the request gives and your own knowledge to fill in what it leaves out, but never invent numbers, dates, or durations. ${presentationInstruction("that names the progression")}
Icons: use a Tabler icon that fits the stage (such as tabler:seedling, tabler:plant, tabler:trending-up, tabler:trophy, tabler:crown). When a stage is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:github-light, thesvg-color:slack).`;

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
          title: { type: "string", minLength: 1, maxLength: 32 },
          description: { type: "string", minLength: 1, maxLength: 80 },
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
  requireList(value.steps, "steps", { min: 3, max: 6, noun: "stages" });
  const steps = value.steps.map(validStep);
  requireAllOrNone(steps, "description", "Give a description for every stage or for none");
  return { ...presentationText(value), steps };
}

export function render({ title, subtext, steps }, { measureText, options }) {
  const layout = layoutStaircase(steps, measureText, options);
  return {
    body: React.createElement(StaircaseBody, { steps, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
