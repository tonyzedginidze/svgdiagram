import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, optionalUnit,
  presentationInstruction, presentationText, requireAllOrNone, requireKnownFields, requireList,
  requireObject, requiredIcon, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { IsometricPedestalsBody, layoutIsometricPedestals } from "./process-isometric-pedestal-columns.jsx";

export const id = "process-isometric-pedestal-columns";

const STEP_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: 20 },
  description: { type: "string", minLength: 1, maxLength: 56 },
  icon: { type: "string", minLength: 1, maxLength: 64 },
  value: {
    type: "number",
    description: "Optional positive numeric metric scaling each pedestal's vertical height proportionally from zero; supply for every step or none.",
  },
};

export const systemInstruction = `Show three to five ordered sequential steps as a horizontal row of true 3D isometric square pedestal blocks, each projecting a vertical tinted light column upward that holds an icon, title, and concise description.
Give each step a short title (1 to 20 characters), a concise description (1 to 56 characters), and an icon. ${NODE_ICON_INSTRUCTION}
Include numeric step values only when the request supplies a positive quantity for every step (with an optional shared unit of 1 to 16 characters). Never invent numbers, dates, or metrics. ${presentationInstruction("that names the process")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {
      type: "string",
      minLength: 1,
      maxLength: 16,
      description: "Optional unit shared by step values; supply only when steps include value.",
    },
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
  const entry = {
    title: requiredText(step.title, `${field}.title`, { max: 20 }),
    description: requiredText(step.description, `${field}.description`, { max: 56 }),
    icon: requiredIcon(step.icon, `${field}.icon`),
  };
  if (step.value !== undefined) {
    entry.value = requiredNumber(step.value, `${field}.value`, { positive: true });
  }
  return entry;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { min: 3, max: 5, noun: "steps" }).map(validStep);
  requireAllOrNone(steps, "value", "steps[].value must be supplied for every step or for none");
  const hasValues = steps[0].value !== undefined;
  const unit = optionalUnit(value.unit, "unit", { max: 16 });
  if (unit !== undefined && !hasValues) {
    throw new TypeError("unit requires numeric step values");
  }
  return {
    ...presentationText(value),
    ...(unit !== undefined ? { unit } : {}),
    steps,
  };
}

export function render({ title, subtext, unit, steps }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutIsometricPedestals({ unit, steps }, measureText, renderOptions, localize);
  return {
    body: React.createElement(IsometricPedestalsBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
