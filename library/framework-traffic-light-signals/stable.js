import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { TrafficLightBody, layoutTrafficLight } from "./framework-traffic-light-signals.jsx";

export const id = "framework-traffic-light-signals";

const LIMITS = Object.freeze({ levels: 3, title: 26, description: 96 });

export const systemInstruction = `Extract three decision levels for a traffic-light rubric, in this order: levels[0] is the stop condition, levels[1] is the caution or review condition, and levels[2] is the proceed condition.
Copy the supplied titles (1 to ${LIMITS.title} characters) and describe the concrete criterion or response for each level (1 to ${LIMITS.description} characters), in the language of the request. The position assigns the signal color, so generic status names and alternate actions are not part of the description. Use only supplied numbers, percentages and dates.
${presentationInstruction("that names the three-level signal rubric or decision criteria")}`;

const levelProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    levels: {
      type: "array",
      minItems: LIMITS.levels,
      maxItems: LIMITS.levels,
      items: {
        type: "object",
        additionalProperties: false,
        properties: levelProperties,
        required: ["title", "description"],
      },
    },
  },
  required: ["levels"],
};

export const options = Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validLevel(level, index) {
  const path = `levels[${index}]`;
  requireObject(level, path);
  requireKnownFields(level, path, levelProperties);
  return {
    title: requiredText(level.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(level.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const levels = requireList(value.levels, "levels", { min: LIMITS.levels, max: LIMITS.levels, noun: "levels" }).map(validLevel);
  requireDistinctText(levels.map((level) => level.title), "level titles");
  return { ...presentationText(value), levels };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutTrafficLight(parameters, measureText, options);
  return { body: React.createElement(TrafficLightBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
