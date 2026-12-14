import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requiredText,
} from "svgdiagram-ai/kit";
import {
  layoutDiagram,
  DiagramBody,
} from "./process-conical-slices-owned-stage-notes.jsx";

export const id = "process-conical-slices-owned-stage-notes";

const properties = {
  stages: {
    type: "array",
    minItems: 3,
    maxItems: 5,
    items: {
      type: "object",
      additionalProperties: false,
      properties: {
        label: {
          type: "string",
          minLength: 1,
          maxLength: 24,
        },
        description: {
          type: "string",
          minLength: 1,
          maxLength: 54,
        },
      },
      required: ["label", "description"],
    },
  },
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties },
  required: ["stages"],
};
export const systemInstruction =
  "Show 3\u20135 ordered qualitative focus stages. Each label is 1\u201324 characters and description 1\u201354. The narrowing cone shows increasing focus, not population counts, conversion rates, time or amounts. Preserve order and supplied status; never invent metrics, dates or completion." +
  " " +
  presentationInstruction("that names the subject");
export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Composition accent", optional: true },
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", {
    min: 3,
    max: 5,
    noun: "stages",
  }).map((stage, index) => {
    const field = `stages[${index}]`;
    requireKnownFields(stage, field, properties.stages.items.properties);
    return {
      label: requiredText(stage.label, `${field}.label`, { max: 24 }),
      description: requiredText(stage.description, `${field}.description`, {
        max: 54,
      }),
    };
  });
  return { ...presentationText(value), stages };
}
export function render(parameters, { measureText, options }) {
  const layout = layoutDiagram(parameters, measureText, options);
  return {
    body: React.createElement(DiagramBody, { layout, options }),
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
