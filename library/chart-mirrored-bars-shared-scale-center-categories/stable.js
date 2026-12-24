import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireKnownFields,
  requireList,
  requiredText,
  requireDistinctText,
  requiredNumber,
} from "svgdiagram-ai/kit";
import {
  layoutDiagram,
  DiagramBody,
} from "./chart-mirrored-bars-shared-scale-center-categories.jsx";
export const id = "chart-mirrored-bars-shared-scale-center-categories";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
export const systemInstruction =
  "Compare two supplied nonnegative value series in three to seven exactly corresponding category rows. Supply beforeLabel and afterLabel up to 24 characters, unit up to 12 characters, and changes each with aspect up to 22 characters and finite before and after amounts from 0 to 1000000000 in the same unit. Values come only from the request, never invent them. Bars extend in opposite directions from one center category spine on one common zero-based scale. Zero has no painted length. Preserve row order; no signs or mixed units. Suitable for channel demand, workforce profiles and offer feature measurements. " +
  presentationInstruction("that names the measured comparison");
const rowProperties = {
  aspect: text(22),
  before: { type: "number", minimum: 0, maximum: 1000000000 },
  after: { type: "number", minimum: 0, maximum: 1000000000 },
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    beforeLabel: text(24),
    afterLabel: text(24),
    unit: text(12),
    changes: {
      type: "array",
      minItems: 3,
      maxItems: 7,
      items: {
        type: "object",
        additionalProperties: false,
        properties: rowProperties,
        required: ["aspect", "before", "after"],
      },
    },
  },
  required: ["beforeLabel", "afterLabel", "unit", "changes"],
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const changes = requireList(value.changes, "changes", {
    min: 3,
    max: 7,
    noun: "categories",
  }).map((r, i) => {
    requireKnownFields(r, `changes[${i}]`, rowProperties);
    return {
      aspect: requiredText(r.aspect, `changes[${i}].aspect`, { max: 22 }),
      before: requiredNumber(r.before, `changes[${i}].before`, {
        min: 0,
        max: 1000000000,
      }),
      after: requiredNumber(r.after, `changes[${i}].after`, {
        min: 0,
        max: 1000000000,
      }),
    };
  });
  requireDistinctText(
    changes.map((r) => r.aspect),
    "Categories",
  );
  const beforeLabel = requiredText(value.beforeLabel, "beforeLabel", {
      max: 24,
    }),
    afterLabel = requiredText(value.afterLabel, "afterLabel", { max: 24 });
  requireDistinctText([beforeLabel, afterLabel], "Series names");
  return {
    ...presentationText(value),
    beforeLabel,
    afterLabel,
    unit: requiredText(value.unit, "unit", { max: 12 }),
    changes,
  };
}
export function render(parameters, { measureText, label: localize = englishLabels }) {
  const layout = layoutDiagram(parameters, measureText, localize);
  return {
    body: React.createElement(DiagramBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}
export default { id, systemInstruction, responseSchema, validate, render };
