import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, englishLabels, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./sankey-branch-allocation.jsx";

export const id = "sankey-branch-allocation";
const rowsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 24},
  group: {"type": "string", "minLength": 1, "maxLength": 20},
  value: {"type": "integer", "minimum": 1, "maximum": 1000000},
};
export const systemInstruction = `One allocation splits first by group, then into named uses. The two splits retain the same unit scale. Supply three to six mutually exclusive terminal allocations in two or three named groups. The chart derives every group and root total. Preserve supplied values and labels. ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 14},
    label: {"type": "string", "minLength": 1, "maxLength": 24},
    rows: { type: "array", minItems: 3, maxItems: 6, items: { type: "object", additionalProperties: false, properties: rowsFields, required: Object.keys(rowsFields) } },
  },
  required: ["unit", "label", "rows"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const unit = requiredText(value.unit, "unit", { max: 14 });
  const label = requiredText(value.label, "label", { max: 24 });
  const rows = requireList(value.rows, "rows", { min: 3, max: 6, noun: "rows" }).map((item, i) => {
    const field = `rows[${i}]`;
    requireKnownFields(item, field, rowsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 24 }),
      group: requiredText(item.group, field + ".group", { max: 20 }),
      value: requiredNumber(item.value, field + ".value", { min: 1, max: 1000000, integer: true }),
    };
  });
  requireDistinctText(rows.map(item => item.label), "rows labels");
  const groups = new Set(rows.map(row => row.group));
  if (groups.size < 2 || groups.size > 3) throw new TypeError("rows: use two or three allocation groups");
  return { ...presentationText(value), unit, label, rows };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(parameters, measureText, options, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
