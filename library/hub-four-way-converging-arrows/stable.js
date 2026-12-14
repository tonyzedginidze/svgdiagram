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
import { Body, layout } from "./hub-four-way-converging-arrows.jsx";

export const id = "hub-four-way-converging-arrows";

const LIMITS = Object.freeze({
  inputs: 4,
  hubTitle: 22,
  hubDescription: 72,
  inputTitle: 22,
  inputDescription: 88,
});

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const hubProperties = {
  title: text(LIMITS.hubTitle),
  description: text(LIMITS.hubDescription),
};

const inputProperties = {
  icon: { type: "string", minLength: 1 },
  title: text(LIMITS.inputTitle),
  description: text(LIMITS.inputDescription),
};

const properties = {
  hub: {
    type: "object",
    additionalProperties: false,
    properties: hubProperties,
    required: Object.keys(hubProperties),
  },
  inputs: {
    type: "array",
    minItems: LIMITS.inputs,
    maxItems: LIMITS.inputs,
    items: {
      type: "object",
      additionalProperties: false,
      properties: inputProperties,
      required: Object.keys(inputProperties),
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

export const systemInstruction = `Show four equal inputs, levers, or pillars converging symmetrically onto one shared central outcome. Provide hub with title up to ${LIMITS.hubTitle} characters and description up to ${LIMITS.hubDescription} characters naming the central outcome. Provide exactly four entries in inputs (placed top-left, top-right, bottom-left, bottom-right), each with icon, concise title up to ${LIMITS.inputTitle} characters, and informative description up to ${LIMITS.inputDescription} characters. All four wings have equal schematic weight and do not encode sequence, rank, or numeric share. Never invent metrics, dates, or evidence not in the request; preserve supplied order and wording. Identify illustrative or hypothetical examples in subtext. ${NODE_ICON_INSTRUCTION} ${presentationInstruction("that names the converging relationship")}`;

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireKnownFields(value.hub, "hub", hubProperties);
  const hub = {
    title: requiredText(value.hub.title, "hub.title", { max: LIMITS.hubTitle }),
    description: requiredText(value.hub.description, "hub.description", { max: LIMITS.hubDescription }),
  };
  requireList(value.inputs, "inputs", {
    min: LIMITS.inputs,
    max: LIMITS.inputs,
    noun: "converging inputs",
  });
  const inputs = value.inputs.map((item, index) => {
    const field = `inputs[${index}]`;
    requireKnownFields(item, field, inputProperties);
    return {
      icon: requiredIcon(item.icon, `${field}.icon`),
      title: requiredText(item.title, `${field}.title`, { max: LIMITS.inputTitle }),
      description: requiredText(item.description, `${field}.description`, { max: LIMITS.inputDescription }),
    };
  });
  return {
    ...presentationText(value),
    hub,
    inputs,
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
