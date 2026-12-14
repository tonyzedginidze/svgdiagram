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
} from "./pyramid-projected-cube-tier-components.jsx";
export const id = "pyramid-projected-cube-tier-components";
export const systemInstruction =
  "Show three or four ordered levels from top to bottom. Each has label up to 24 characters and component labels up to 24 characters. Level one has exactly one component, level two exactly two and so on; only use this complete triangular component pattern. Retain every supplied component once, with one keyed block per component. All blocks share the same schematic projected size; no volume, capacity, performance or quantitative importance is inferred. Do not invent quantities or claim physical structural feasibility." +
  " " +
  presentationInstruction("that names the subject");
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    levels: {
      type: "array",
      minItems: 3,
      maxItems: 4,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          label: { type: "string", minLength: 1, maxLength: 24 },
          components: {
            type: "array",
            minItems: 1,
            maxItems: 4,
            items: { type: "string", minLength: 1, maxLength: 24 },
          },
        },
        required: ["label", "components"],
      },
    },
  },
  required: ["levels"],
};
responseSchema.properties = {
  ...STABLE_RESPONSE_PROPERTIES,
  ...responseSchema.properties,
};
export const options = {
  ...Object.fromEntries(
    [
      "typography",
      "spacing",
      "cardShape",
      "cardFill",
      "finish",
      "colors",
      "palette",
    ].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]),
  ),
  accent: { type: "color", label: "Accent", optional: true },
};
options.cardShape = { ...options.cardShape, default: "square" };
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const levels = requireList(value.levels, "levels", {
    min: 3,
    max: 4,
    noun: "levels",
  }).map((v, i) => {
    requireKnownFields(v, `levels[${i}]`, { label: true, components: true });
    const components = requireList(v.components, `levels[${i}].components`, {
      min: i + 1,
      max: i + 1,
      noun: "tier components",
    }).map((c, j) =>
      requiredText(c, `levels[${i}].components[${j}]`, { max: 24 }),
    );
    return {
      label: requiredText(v.label, `levels[${i}].label`, { max: 24 }),
      components,
    };
  });
  requireDistinctText(
    levels.map((v) => v.label),
    "level labels",
  );
  return { ...presentationText(value), levels };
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
