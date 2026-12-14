import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requiredText,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import {
  Body,
  layoutDiagram,
} from "./pyramid-curved-bands-paired-ascent-rails.jsx";
export const id = "pyramid-curved-bands-paired-ascent-rails";
export const systemInstruction =
  "Show three to five levels ordered from top to bottom, each with label up to 24 characters and description up to 40 characters. Left and right each name a whole-model upward progression up to 20 characters. Preserve supplied level order and progression meaning. Curved boundaries and taper are schematic, not area or performance measures. Do not invent completion or outcomes." +
  " " +
  presentationInstruction("that names the subject");
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    left: {
      type: "object",
      additionalProperties: false,
      properties: { name: { type: "string", minLength: 1, maxLength: 20 } },
      required: ["name"],
    },
    right: {
      type: "object",
      additionalProperties: false,
      properties: { name: { type: "string", minLength: 1, maxLength: 20 } },
      required: ["name"],
    },
    levels: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          label: { type: "string", minLength: 1, maxLength: 24 },
          description: { type: "string", minLength: 1, maxLength: 40 },
        },
        required: ["label", "description"],
      },
    },
  },
  required: ["left", "right", "levels"],
};
responseSchema.properties = {
  ...STABLE_RESPONSE_PROPERTIES,
  ...responseSchema.properties,
};
export const options = {
  ...Object.fromEntries(
    ["typography", "spacing", "colors", "palette", "cardFill"].map((key) => [
      key,
      DESIGN_STYLE_OPTIONS[key],
    ]),
  ),
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const side = (key) => {
    requireKnownFields(value[key], key, { name: true });
    return { name: requiredText(value[key].name, `${key}.name`, { max: 20 }) };
  };
  const levels = requireList(value.levels, "levels", {
    min: 3,
    max: 5,
    noun: "levels",
  }).map((v, i) => {
    requireKnownFields(v, `levels[${i}]`, { label: true, description: true });
    return {
      label: requiredText(v.label, `levels[${i}].label`, { max: 24 }),
      description: requiredText(v.description, `levels[${i}].description`, {
        max: 40,
      }),
    };
  });
  requireDistinctText(
    levels.map((v) => v.label),
    "level labels",
  );
  return {
    ...presentationText(value),
    left: side("left"),
    right: side("right"),
    levels,
  };
}
export function render(parameters, { measureText, options }) {
  const layout = layoutDiagram(parameters, measureText, options);
  return {
    body: React.createElement(Body, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}
export default {
  id,
  systemInstruction,
  responseSchema,
  options,
  validate,
  render,
};
