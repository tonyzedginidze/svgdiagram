import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./gauge-battery-bank.jsx";

export const id = "gauge-battery-bank";
const rowsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 30},
  value: {"type": "number", "minimum": 0, "maximum": 100},
};
export const systemInstruction = `Each battery fills to its reported charge. A shared reserve threshold is marked independently on every casing. Use for two to five devices or storage banks with supplied percentages and one shared minimum charge. Preserve supplied values and labels. ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    target: {"type": "number", "minimum": 0, "maximum": 100},
    rows: { type: "array", minItems: 2, maxItems: 5, items: { type: "object", additionalProperties: false, properties: rowsFields, required: Object.keys(rowsFields) } },
  },
  required: ["target", "rows"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const target = requiredNumber(value.target, "target", { min: 0, max: 100 });
  const rows = requireList(value.rows, "rows", { min: 2, max: 5, noun: "rows" }).map((item, i) => {
    const field = `rows[${i}]`;
    requireKnownFields(item, field, rowsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 30 }),
      value: requiredNumber(item.value, field + ".value", { min: 0, max: 100 }),
    };
  });
  requireDistinctText(rows.map(item => item.label), "rows labels");
  return { ...presentationText(value), target, rows };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(parameters, measureText, options, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
