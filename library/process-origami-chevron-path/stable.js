import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { OrigamiChevronBody, layoutOrigamiChevron } from "./process-origami-chevron-path.jsx";

export const id = "process-origami-chevron-path";

const STEP_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: 26 },
  description: { type: "string", minLength: 1, maxLength: 78 },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show three to five sequential steps of a linear process, launch sequence, or operational workflow as interlocking origami-folded chevron banners.
Give each step a title of 1 to 26 characters, a concise description of 1 to 78 characters, and a fitting Tabler icon (such as tabler:target-arrow, tabler:search, tabler:settings, tabler:chart-bar) or a thesvg-color logo for a named product or company. Never invent numbers, dates, or metrics. ${presentationInstruction("that names the process")}`;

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
    title: requiredText(step.title, `${field}.title`, { max: 26 }),
    description: requiredText(step.description, `${field}.description`, { max: 78 }),
    icon: requiredIcon(step.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const list = requireList(value.steps, "steps", { min: 3, max: 5, noun: "steps" });
  return { ...presentationText(value), steps: list.map(validStep) };
}

export function render({ title, subtext, steps }, { measureText, options: renderOptions }) {
  const layout = layoutOrigamiChevron(steps, measureText, renderOptions);
  return {
    body: React.createElement(OrigamiChevronBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
