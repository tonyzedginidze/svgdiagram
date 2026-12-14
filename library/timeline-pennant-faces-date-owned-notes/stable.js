import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requiredText,
  optionalTimeLabel,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import {
  Body,
  layoutDiagram,
} from "./timeline-pennant-faces-date-owned-notes.jsx";
export const id = "timeline-pennant-faces-date-owned-notes";
export const systemInstruction =
  "Show three to six chronologically ordered entries. Each entry has date up to 16 characters, label up to 24 characters and description up to 42 characters. Preserve supplied dates and order; never invent them. Dated pennant faces establish exact ownership of the aligned milestone name above and supporting note below. Distances are schematic." +
  " " +
  presentationInstruction("that names the subject");
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    entries: {
      type: "array",
      minItems: 3,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          date: { type: "string", minLength: 1, maxLength: 16 },
          label: { type: "string", minLength: 1, maxLength: 24 },
          description: { type: "string", minLength: 1, maxLength: 42 },
        },
        required: ["date", "label", "description"],
      },
    },
  },
  required: ["entries"],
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
  const entries = requireList(value.entries, "entries", {
    min: 3,
    max: 6,
    noun: "entries",
  }).map((v, i) => {
    requireKnownFields(v, `entries[${i}]`, {
      date: true,
      label: true,
      description: true,
    });
    return {
      date: optionalTimeLabel(requiredText(v.date, `entries[${i}].date`, { max: 16 }), `entries[${i}].date`, { max: 16 }),
      label: requiredText(v.label, `entries[${i}].label`, { max: 24 }),
      description: requiredText(v.description, `entries[${i}].description`, {
        max: 42,
      }),
    };
  });
  requireDistinctText(
    entries.map((v) => v.date),
    "entries",
  );
  return { ...presentationText(value), entries };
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
