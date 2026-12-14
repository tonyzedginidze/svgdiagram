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
import { Body, layoutDiagram } from "./framework-four-lenses-shared-focus.jsx";
export const id = "framework-four-lenses-shared-focus";
export const systemInstruction =
  "Show exactly four conceptual lenses clockwise from top. Each has a name up to 22 characters and description up to 32 characters. Center up to 26 characters names the explicitly supplied shared focus. The overlapping lenses express simultaneous consideration of the same subject. They do not classify records or imply pairwise or triple set membership. Never invent a shared conclusion from four unrelated perspectives." +
  " " +
  presentationInstruction("that names the subject");
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    center: { type: "string", minLength: 1, maxLength: 26 },
    groups: {
      type: "array",
      minItems: 4,
      maxItems: 4,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string", minLength: 1, maxLength: 22 },
          description: { type: "string", minLength: 1, maxLength: 32 },
        },
        required: ["name", "description"],
      },
    },
  },
  required: ["center", "groups"],
};
responseSchema.properties = {
  ...STABLE_RESPONSE_PROPERTIES,
  ...responseSchema.properties,
};
export const options = {
  ...Object.fromEntries(
    ["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]),
  ),
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const groups = requireList(value.groups, "groups", {
    min: 4,
    max: 4,
    noun: "conceptual lenses",
  }).map((v, i) => {
    requireKnownFields(v, `groups[${i}]`, { name: true, description: true });
    return {
      name: requiredText(v.name, `groups[${i}].name`, { max: 22 }),
      description: requiredText(v.description, `groups[${i}].description`, {
        max: 32,
      }),
    };
  });
  requireDistinctText(
    groups.map((v) => v.name),
    "lens names",
  );
  return {
    ...presentationText(value),
    center: requiredText(value.center, "center", { max: 26 }),
    groups,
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
