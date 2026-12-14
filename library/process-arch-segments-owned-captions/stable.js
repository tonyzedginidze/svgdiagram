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
} from "./process-arch-segments-owned-captions.jsx";
export const id = "process-arch-segments-owned-captions";
export const systemInstruction =
  "Show three to five ordered stages. Each has a label up to 22 characters and description up to 36 characters. Preserve stage order along the open arch from left to right. The arch is a schematic progression, never an emotion, performance or duration scale. Do not invent completion, numbers or dates." +
  " " +
  presentationInstruction("that names the subject");
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    stages: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          label: { type: "string", minLength: 1, maxLength: 22 },
          description: { type: "string", minLength: 1, maxLength: 36 },
        },
        required: ["label", "description"],
      },
    },
  },
  required: ["stages"],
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
  const stages = requireList(value.stages, "stages", {
    min: 3,
    max: 5,
    noun: "stages",
  }).map((v, i) => {
    requireKnownFields(v, `stages[${i}]`, { label: true, description: true });
    return {
      label: requiredText(v.label, `stages[${i}].label`, { max: 22 }),
      description: requiredText(v.description, `stages[${i}].description`, {
        max: 36,
      }),
    };
  });
  requireDistinctText(
    stages.map((v) => v.label),
    "stages",
  );
  return { ...presentationText(value), stages };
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
