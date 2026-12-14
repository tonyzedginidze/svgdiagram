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
import { Body, layout } from "./cycle-four-step-infinity-loop.jsx";

export const id = "cycle-four-step-infinity-loop";

const LIMITS = Object.freeze({
  stages: 4,
  title: 22,
  description: 96,
});

const hubProperties = {
  icon: { type: "string", minLength: 1 },
};

const stageProperties = {
  icon: { type: "string", minLength: 1 },
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

const properties = {
  hub: {
    type: "object",
    additionalProperties: false,
    properties: hubProperties,
    required: Object.keys(hubProperties),
  },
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

export const systemInstruction = `Show a continuous four-stage repeating cycle as a figure-8 infinity loop with a central crossover hub icon and four aligned summary cards below. Provide hub with icon (such as tabler:refresh or tabler:infinity). Provide exactly four ordered entries in stages following the continuous figure-8 traversal (01 top-left, 02 bottom-right, 03 top-right, 04 bottom-left), each with icon, concise title up to ${LIMITS.title} characters, and informative description up to ${LIMITS.description} characters. Stage numbers derive from supplied order. All four quadrants carry equal schematic arc length and do not encode elapsed duration or share. Never invent metrics, dates, or evidence not in the request; preserve supplied order and wording. Identify illustrative or hypothetical examples in subtext. ${NODE_ICON_INSTRUCTION} ${presentationInstruction("that names the continuous four-stage loop")}`;

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireKnownFields(value.hub, "hub", hubProperties);
  const hub = {
    icon: requiredIcon(value.hub.icon, "hub.icon"),
  };
  requireList(value.stages, "stages", {
    min: LIMITS.stages,
    max: LIMITS.stages,
    noun: "infinity loop stages",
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
    hub,
    stages,
  };
}

export function render(parameters, { measureText, options: renderOptions }) {
  const measured = layout(parameters, measureText, renderOptions);
  return {
    body: React.createElement(Body, { layout: measured, parameters, options: renderOptions }),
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
