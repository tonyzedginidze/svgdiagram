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
import { Body, layoutDiagram } from "./framework-opposed-fans-shared-core.jsx";
export const id = "framework-opposed-fans-shared-core";
export const systemInstruction =
  "Show a shared center up to 24 characters between two independently named perspectives. Left and right each have a name up to 24 characters and two to four concise sector labels up to 22 characters. Preserve membership and order within each perspective. The opposite fans show two views of the same core, not directed flows, a cycle or numerical shares." +
  " " +
  presentationInstruction("that names the subject");
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    center: { type: "string", minLength: 1, maxLength: 24 },
    left: {
      type: "object",
      additionalProperties: false,
      properties: {
        name: { type: "string", minLength: 1, maxLength: 24 },
        segments: {
          type: "array",
          minItems: 2,
          maxItems: 4,
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              label: { type: "string", minLength: 1, maxLength: 22 },
            },
            required: ["label"],
          },
        },
      },
      required: ["name", "segments"],
    },
    right: {
      type: "object",
      additionalProperties: false,
      properties: {
        name: { type: "string", minLength: 1, maxLength: 24 },
        segments: {
          type: "array",
          minItems: 2,
          maxItems: 4,
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              label: { type: "string", minLength: 1, maxLength: 22 },
            },
            required: ["label"],
          },
        },
      },
      required: ["name", "segments"],
    },
  },
  required: ["center", "left", "right"],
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
    const v = value[key];
    requireKnownFields(v, key, { name: true, segments: true });
    const segments = requireList(v.segments, `${key}.segments`, {
      min: 2,
      max: 4,
      noun: "records",
    }).map((s, i) => {
      requireKnownFields(s, `${key}.segments[${i}]`, { label: true });
      return {
        label: requiredText(s.label, `${key}.segments[${i}].label`, {
          max: 22,
        }),
      };
    });
    requireDistinctText(
      segments.map((s) => s.label),
      `${key} labels`,
    );
    return { name: requiredText(v.name, `${key}.name`, { max: 24 }), segments };
  };
  return {
    ...presentationText(value),
    center: requiredText(value.center, "center", { max: 24 }),
    left: side("left"),
    right: side("right"),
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
