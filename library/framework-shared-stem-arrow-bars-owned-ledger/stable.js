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
} from "./framework-shared-stem-arrow-bars-owned-ledger.jsx";
export const id = "framework-shared-stem-arrow-bars-owned-ledger";
export const systemInstruction =
  "Show one shared center up to 26 characters and three to six branches. Each branch has label up to 24 characters and description up to 44 characters. Every arrow bar and its aligned note belong to the same branch; preserve order. The shared stem establishes one common origin. Width and bar height do not encode amounts, ranking, duration or success." +
  " " +
  presentationInstruction("that names the subject");
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    center: { type: "string", minLength: 1, maxLength: 26 },
    branches: {
      type: "array",
      minItems: 3,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          label: { type: "string", minLength: 1, maxLength: 24 },
          description: { type: "string", minLength: 1, maxLength: 44 },
        },
        required: ["label", "description"],
      },
    },
  },
  required: ["center", "branches"],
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
  const branches = requireList(value.branches, "branches", {
    min: 3,
    max: 6,
    noun: "branches",
  }).map((v, i) => {
    requireKnownFields(v, `branches[${i}]`, { label: true, description: true });
    return {
      label: requiredText(v.label, `branches[${i}].label`, { max: 24 }),
      description: requiredText(v.description, `branches[${i}].description`, {
        max: 44,
      }),
    };
  });
  requireDistinctText(
    branches.map((v) => v.label),
    "branch labels",
  );
  return {
    ...presentationText(value),
    center: requiredText(value.center, "center", { max: 26 }),
    branches,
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
