import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { StaircaseRibbonBody, layoutStaircaseRibbon } from "./process-staircase-ribbon-steps.jsx";

export const id = "process-staircase-ribbon-steps";

const STEP_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: 28 },
  description: { type: "string", minLength: 1, maxLength: 54 },
};

export const systemInstruction = `Show three to six ordered ascending steps of a staircase process, rollout roadmap, or maturity progression, climbing from step 1 at the bottom to the final step at the top.
Give each step a title of 1 to 28 characters and a concise description of 1 to 54 characters that fits inside the horizontal ribbon bar. Never invent numbers, dates, or metrics. ${presentationInstruction("that names the process")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: 3,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        properties: STEP_FIELDS,
        required: ["title", "description"],
      },
    },
  },
  required: ["steps"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish,
  accent: { type: "color", label: "Accent", optional: true },
};

function validStep(step, index) {
  const field = `steps[${index}]`;
  requireKnownFields(step, field, STEP_FIELDS);
  return {
    title: requiredText(step.title, `${field}.title`, { max: 28 }),
    description: requiredText(step.description, `${field}.description`, { max: 54 }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const list = requireList(value.steps, "steps", { min: 3, max: 6, noun: "steps" });
  return { ...presentationText(value), steps: list.map(validStep) };
}

export function render({ title, subtext, steps }, { measureText, options: renderOptions }) {
  const layout = layoutStaircaseRibbon(steps, measureText, renderOptions);
  return {
    body: React.createElement(StaircaseRibbonBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
