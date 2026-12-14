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
} from "./framework-petal-lobes-owned-note-fields.jsx";
export const id = "framework-petal-lobes-owned-note-fields";
export const systemInstruction =
  "Show three to six peer contributions. Each group has a name up to 24 characters and description up to 36 characters. Center up to 26 characters names their shared subject. Preserve group order around the center. Equal contribution lobes express peers around a whole, not a process, cycle, ranking, quantitative shares or parent-child subfields." +
  " " +
  presentationInstruction("that names the subject");
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    center: { type: "string", minLength: 1, maxLength: 26 },
    groups: {
      type: "array",
      minItems: 3,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string", minLength: 1, maxLength: 24 },
          description: { type: "string", minLength: 1, maxLength: 36 },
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
    ["typography", "spacing", "colors", "palette"].map((key) => [
      key,
      DESIGN_STYLE_OPTIONS[key],
    ]),
  ),
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const groups = requireList(value.groups, "groups", {
    min: 3,
    max: 6,
    noun: "peer contributions",
  }).map((v, i) => {
    requireKnownFields(v, `groups[${i}]`, { name: true, description: true });
    return {
      name: requiredText(v.name, `groups[${i}].name`, { max: 24 }),
      description: requiredText(v.description, `groups[${i}].description`, {
        max: 36,
      }),
    };
  });
  requireDistinctText(
    groups.map((v) => v.name),
    "contribution names",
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
