import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireKnownFields,
  requireList,
  requiredText,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import {
  layoutDiagram,
  DiagramBody,
} from "./comparison-mirrored-criteria-ribbon-flags.jsx";
export const id = "comparison-mirrored-criteria-ribbon-flags";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
export const systemInstruction =
  "Compare exactly two named alternatives using three to six corresponding criteria. Supply beforeLabel and afterLabel up to 24 characters naming the alternatives. changes contains aspect up to 22 characters and before and after text up to 50 characters each. Every row owns both values and its criterion. Mirrored flags face the exact central criterion; order is preserved. Use for service offers, policies or working methods. Values are supplied descriptions, not scores or measured lengths; do not imply a winner or numerical magnitude from flag width. " +
  presentationInstruction("that names the compared alternatives");
const rowProperties = { aspect: text(22), before: text(50), after: text(50) };
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    beforeLabel: text(24),
    afterLabel: text(24),
    changes: {
      type: "array",
      minItems: 3,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        properties: rowProperties,
        required: ["aspect", "before", "after"],
      },
    },
  },
  required: ["beforeLabel", "afterLabel", "changes"],
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const changes = requireList(value.changes, "changes", {
    min: 3,
    max: 6,
    noun: "criteria",
  }).map((r, i) => {
    requireKnownFields(r, `changes[${i}]`, rowProperties);
    return {
      aspect: requiredText(r.aspect, `changes[${i}].aspect`, { max: 22 }),
      before: requiredText(r.before, `changes[${i}].before`, { max: 50 }),
      after: requiredText(r.after, `changes[${i}].after`, { max: 50 }),
    };
  });
  requireDistinctText(
    changes.map((r) => r.aspect),
    "Criteria",
  );
  const beforeLabel = requiredText(value.beforeLabel, "beforeLabel", {
      max: 24,
    }),
    afterLabel = requiredText(value.afterLabel, "afterLabel", { max: 24 });
  requireDistinctText([beforeLabel, afterLabel], "Alternatives");
  return { ...presentationText(value), beforeLabel, afterLabel, changes };
}
export function render(parameters, { measureText }) {
  const layout = layoutDiagram(parameters, measureText);
  return {
    body: React.createElement(DiagramBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}
export default { id, systemInstruction, responseSchema, validate, render };
