import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  NODE_ICON_INSTRUCTION,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { Body, layout } from "./cycle-triangular-synergy-loop.jsx";

export const id = "cycle-triangular-synergy-loop";

const LIMITS = Object.freeze({
  stages: 3,
  title: 24,
  description: 110,
});

const stageProperties = {
  icon: { type: "string", minLength: 1 },
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

const properties = {
  stages: {
    type: "array",
    minItems: LIMITS.stages,
    maxItems: LIMITS.stages,
    items: {
      type: "object",
      additionalProperties: false,
      properties: stageProperties,
      required: Object.keys(stageProperties),
    },
  },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties },
  required: Object.keys(properties),
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  colors: { ...DESIGN_STYLE_OPTIONS.colors, default: "palette" },
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

export const systemInstruction = `Show three mutually reinforcing stages or pillars as three interlocking ribbon arms forming an equilateral synergy triangle with leader-linked callout cards. Provide exactly three entries in stages (placed top-left, right, and bottom around the triangle), each with icon, concise title up to ${LIMITS.title} characters, and informative description up to ${LIMITS.description} characters. All three arms carry equal schematic weight and do not encode quantitative shares or durations. Never invent metrics, dates, or evidence not in the request; preserve supplied order and wording. Identify illustrative or hypothetical examples in subtext. ${NODE_ICON_INSTRUCTION} ${presentationInstruction("that names the three-part synergy loop")}`;

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.stages, "stages", {
    min: LIMITS.stages,
    max: LIMITS.stages,
    noun: "synergy loop stages",
  });
  const stages = value.stages.map((item, index) => {
    const field = `stages[${index}]`;
    requireKnownFields(item, field, stageProperties);
    return {
      icon: requiredIcon(item.icon, `${field}.icon`),
      title: requiredText(item.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(item.description, `${field}.description`, { max: LIMITS.description }),
    };
  });
  return {
    ...presentationText(value),
    stages,
  };
}

export function render(parameters, { measureText, options: renderOptions }) {
  const measured = layout(parameters, measureText, renderOptions);
  return {
    body: React.createElement(Body, { layout: measured, options: renderOptions }),
    width: measured.width,
    height: measured.height,
    text: presentationText(parameters),
  };
}

export default {
  id,
  responseSchema,
  systemInstruction,
  options,
  validate,
  render,
};
