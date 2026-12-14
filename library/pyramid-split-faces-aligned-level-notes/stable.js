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
} from "./pyramid-split-faces-aligned-level-notes.jsx";
export const id = "pyramid-split-faces-aligned-level-notes";
export const systemInstruction =
  "Show three to five ordered levels from top to bottom. Left and right each name one perspective in up to 20 characters. Each level has a label up to 20 characters and left and right descriptions up to 34 characters each. Preserve exact alignment across perspectives. Taper shows ordered levels, not quantities or proof of causation." +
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
          label: { type: "string", minLength: 1, maxLength: 20 },
          left: {
            type: "object",
            additionalProperties: false,
            properties: {
              description: { type: "string", minLength: 1, maxLength: 34 },
            },
            required: ["description"],
          },
          right: {
            type: "object",
            additionalProperties: false,
            properties: {
              description: { type: "string", minLength: 1, maxLength: 34 },
            },
            required: ["description"],
          },
        },
        required: ["label", "left", "right"],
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
    ["typography", "spacing", "colors", "palette"].map((key) => [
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
    noun: "records",
  }).map((v, i) => {
    requireKnownFields(v, `levels[${i}]`, {
      label: true,
      left: true,
      right: true,
    });
    const note = (key) => {
      requireKnownFields(v[key], `levels[${i}].${key}`, { description: true });
      return {
        description: requiredText(
          v[key].description,
          `levels[${i}].${key}.description`,
          { max: 34 },
        ),
      };
    };
    return {
      label: requiredText(v.label, `levels[${i}].label`, { max: 20 }),
      left: note("left"),
      right: note("right"),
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
