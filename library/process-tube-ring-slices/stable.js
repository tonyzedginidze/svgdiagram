import React from "react";
import {
  DESIGN_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, presentationInstruction,
  presentationText, requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { TubeRingSlicesBody, layoutTubeRingSlices } from "./process-tube-ring-slices.jsx";

export const id = "process-tube-ring-slices";

const STEP_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: 26 },
  description: { type: "string", minLength: 1, maxLength: 64 },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show three to six ordered sequential steps as a horizontal chain of projected hollow 3D tube ring slices, reading left to right with alternating callouts below (odd steps) and above (even steps).
Give each step a concise title (1 to 26 characters), a short description (1 to 64 characters), and an icon. ${NODE_ICON_INSTRUCTION}
Never invent numbers, dates, or metrics. ${presentationInstruction("that names the process")}`;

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
    description: requiredText(step.description, `${field}.description`, { max: 64 }),
    icon: requiredIcon(step.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { min: 3, max: 6, noun: "steps" }).map(validStep);
  return { ...presentationText(value), steps };
}

export function render({ title, subtext, steps }, { measureText, options: renderOptions }) {
  const layout = layoutTubeRingSlices(steps, measureText, renderOptions);
  return {
    body: React.createElement(TubeRingSlicesBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
