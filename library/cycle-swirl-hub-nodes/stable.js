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
import { Body, layout } from "./cycle-swirl-hub-nodes.jsx";

export const id = "cycle-swirl-hub-nodes";

const LIMITS = Object.freeze({
  stages: Object.freeze({ min: 4, max: 6 }),
  hubTitle: 22,
  hubDescription: 36,
  stageTitle: 18,
  stageDescription: 110,
});

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const hubProperties = {
  icon: { type: "string", minLength: 1 },
  title: text(LIMITS.hubTitle),
  description: text(LIMITS.hubDescription),
};

const stageProperties = {
  icon: { type: "string", minLength: 1 },
  title: text(LIMITS.stageTitle),
  description: text(LIMITS.stageDescription),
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
    minItems: LIMITS.stages.min,
    maxItems: LIMITS.stages.max,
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

export const systemInstruction = `Show four to six repeating stages arranged clockwise around a central hub with swept swirl tails and a paired numbered ledger on the right. Provide hub with icon, title up to ${LIMITS.hubTitle} characters, and description up to ${LIMITS.hubDescription} characters naming the repeating loop. Provide ${LIMITS.stages.min} to ${LIMITS.stages.max} ordered stages, each with icon, concise title up to ${LIMITS.stageTitle} characters, and informative description up to ${LIMITS.stageDescription} characters. Stage numbers derive from the supplied clockwise order. Spacing is schematic and does not encode duration, effort, or share. Never invent dates, metrics, or commitments not in the request; preserve supplied stage order and names. Identify fictional examples in subtext. ${NODE_ICON_INSTRUCTION} ${presentationInstruction("that names the repeating cycle")}`;

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireKnownFields(value.hub, "hub", hubProperties);
  const hub = {
    icon: requiredIcon(value.hub.icon, "hub.icon"),
    title: requiredText(value.hub.title, "hub.title", { max: LIMITS.hubTitle }),
    description: requiredText(value.hub.description, "hub.description", { max: LIMITS.hubDescription }),
  };
  requireList(value.stages, "stages", {
    min: LIMITS.stages.min,
    max: LIMITS.stages.max,
    noun: "cycle stages",
  });
  const stages = value.stages.map((stage, index) => {
    const field = `stages[${index}]`;
    requireKnownFields(stage, field, stageProperties);
    return {
      icon: requiredIcon(stage.icon, `${field}.icon`),
      title: requiredText(stage.title, `${field}.title`, { max: LIMITS.stageTitle }),
      description: requiredText(stage.description, `${field}.description`, { max: LIMITS.stageDescription }),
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
