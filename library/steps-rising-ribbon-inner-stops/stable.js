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
import { Body, layoutDiagram } from "./steps-rising-ribbon-inner-stops.jsx";
export const id = "steps-rising-ribbon-inner-stops";
export const systemInstruction =
  "Show three to five ordered steps that build on one another. Each has a label up to 22 characters and description up to 46 characters. A continuous rising ribbon shows progression; height and distance are schematic, not measured values or elapsed time. Preserve supplied order and status; do not invent completion, metrics or dates." +
  " " +
  presentationInstruction("that names the subject");
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    steps: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          label: { type: "string", minLength: 1, maxLength: 22 },
          description: { type: "string", minLength: 1, maxLength: 46 },
        },
        required: ["label", "description"],
      },
    },
  },
  required: ["steps"],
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
  const steps = requireList(value.steps, "steps", {
    min: 3,
    max: 5,
    noun: "records",
  }).map((v, i) => {
    requireKnownFields(v, `steps[${i}]`, { label: true, description: true });
    return {
      label: requiredText(v.label, `steps[${i}].label`, { max: 22 }),
      description: requiredText(v.description, `steps[${i}].description`, {
        max: 46,
      }),
    };
  });
  requireDistinctText(
    steps.map((v) => v.label),
    "step labels",
  );
  return { ...presentationText(value), steps };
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
