import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { Body, layoutPinwheel } from "./cycle-pinwheel-folded-blades.jsx";

export const id = "cycle-pinwheel-folded-blades";

const STAGE_LIMITS = Object.freeze({
  min: 4,
  max: 6,
  centerMax: 22,
  titleMax: 28,
  descriptionMax: 96,
});

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: STAGE_LIMITS.titleMax },
  description: { type: "string", minLength: 1, maxLength: STAGE_LIMITS.descriptionMax },
};

const properties = {
  center: {
    type: "string",
    minLength: 1,
    maxLength: STAGE_LIMITS.centerMax,
    description: "Short label naming the shared core or subject at the center of the pinwheel.",
  },
  stages: {
    type: "array",
    minItems: STAGE_LIMITS.min,
    maxItems: STAGE_LIMITS.max,
    items: {
      type: "object",
      additionalProperties: false,
      properties: stageProperties,
      required: ["title", "description"],
    },
  },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties },
  required: ["center", "stages"],
};

const SUPPORTED_STYLE_KEYS = [
  "cardShape",
  "cardFill",
  "colors",
  "palette",
  "borderWeight",
  "shadow",
  "typography",
  "spacing",
  "finish",
];

export const options = Object.fromEntries(
  SUPPORTED_STYLE_KEYS.map((key) => [key, DESIGN_STYLE_OPTIONS[key]]),
);

export const systemInstruction = `Show four to six ordered repeating stages as interlocking folded pinwheel blades radiating clockwise around one central hub, with each numbered blade linked to a flanking detail card. Give center up to ${STAGE_LIMITS.centerMax} characters naming the shared core. Give stages with ${STAGE_LIMITS.min} to ${STAGE_LIMITS.max} entries in clockwise order, each with title up to ${STAGE_LIMITS.titleMax} characters and a specific, informative description up to ${STAGE_LIMITS.descriptionMax} characters. Stage numbers derive from supplied order. Blades are schematic equal-area shapes and do not encode duration or quantity. Never invent numbers, percentages, dates, or evidence not in the request. Preserve supplied names, wording, and order. Identify fictional or illustrative examples in subtext. ${presentationInstruction("that names the cycle")}`;

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const center = requiredText(value.center, "center", { max: STAGE_LIMITS.centerMax });
  const rawStages = requireList(value.stages, "stages", {
    min: STAGE_LIMITS.min,
    max: STAGE_LIMITS.max,
    noun: "cycle stages",
  });
  const stages = rawStages.map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageProperties);
    return {
      title: requiredText(stage.title, `${field}.title`, { max: STAGE_LIMITS.titleMax }),
      description: requiredText(stage.description, `${field}.description`, { max: STAGE_LIMITS.descriptionMax }),
    };
  });
  return { ...presentationText(value), center, stages };
}

export function render(validated, { measureText, options: renderOptions }) {
  const layout = layoutPinwheel(validated, measureText, renderOptions);
  return {
    body: React.createElement(Body, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: presentationText(validated),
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
