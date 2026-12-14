import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { InboxTraysBody, layoutInboxTrays } from "./chart-inbox-trays.jsx";

export const id = "chart-inbox-trays";
const rowsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 30},
  count: {"type": "integer", "minimum": 0, "maximum": 12},
};
export const systemInstruction = `Compare small queue counts with one visible sheet per waiting item and a common sheet pitch across trays. Use for production proofs, approvals, or review requests. Give the common unit label up to 18 characters. Supply 3 to 5 rows in the desired order, each with a distinct label up to 30 characters and the supplied whole count from 0 to 12. Include empty queues as zero when supplied and never invent queues or counts. ${presentationInstruction("that names the waiting work")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 18},
    rows: { type: "array", minItems: 3, maxItems: 5, items: { type: "object", additionalProperties: false, properties: rowsFields, required: Object.keys(rowsFields) } },
  },
  required: ["unit", "rows"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(value) {
  const fields = responseSchema.properties;
  requireKnownFields(value, "parameters", fields);
  const unit = requiredText(value.unit, "unit", { max: fields.unit.maxLength });
  const rows = requireList(value.rows, "rows", { min: fields.rows.minItems, max: fields.rows.maxItems, noun: "queues" }).map((item, i) => {
    const field = `rows[${i}]`;
    requireKnownFields(item, field, rowsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: rowsFields.label.maxLength }),
      count: requiredNumber(item.count, field + ".count", { min: rowsFields.count.minimum, max: rowsFields.count.maximum, integer: true }),
    };
  });
  requireDistinctText(rows.map(({ label }) => label), "queue labels");
  return { ...presentationText(value), unit, rows };
}
export function render(parameters, { measureText, options }) {
  const layout = layoutInboxTrays(parameters, measureText, options);
  return { body: React.createElement(InboxTraysBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
