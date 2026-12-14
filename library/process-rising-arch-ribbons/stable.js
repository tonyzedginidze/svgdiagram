import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { RisingArchBody, layoutRisingArch } from "./process-rising-arch-ribbons.jsx";

export const id = "process-rising-arch-ribbons";

const STEP_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: 24 },
  description: { type: "string", minLength: 1, maxLength: 72 },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show three to five ascending sequential stages of a growth path, maturity journey, or phased roadmap as continuous 3D rising ribbon arches climbing from bottom-left to top-right.
Give each stage a title of 1 to 24 characters, a concise description of 1 to 72 characters, and a fitting Tabler icon (such as tabler:shield, tabler:heart, tabler:users, tabler:link, tabler:currency-dollar) or a thesvg-color logo for a named product or company. Never invent numbers, dates, or metrics. ${presentationInstruction("that names the progression")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        properties: STEP_FIELDS,
        required: ["title", "description", "icon"],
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
    title: requiredText(step.title, `${field}.title`, { max: 24 }),
    description: requiredText(step.description, `${field}.description`, { max: 72 }),
    icon: requiredIcon(step.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const list = requireList(value.steps, "steps", { min: 3, max: 5, noun: "steps" });
  return { ...presentationText(value), steps: list.map(validStep) };
}

export function render({ title, subtext, steps }, { measureText, options: renderOptions }) {
  const layout = layoutRisingArch(steps, measureText, renderOptions);
  return {
    body: React.createElement(RisingArchBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
