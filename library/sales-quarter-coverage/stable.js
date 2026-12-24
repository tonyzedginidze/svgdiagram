import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./sales-quarter-coverage.jsx";

export const id = "sales-quarter-coverage";
const rowsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 16},
  booked: {"type": "number", "minimum": 0, "maximum": 1000000000.0, "description": "Supplied signed bookings in the common unit. Copy the number with every supplied decimal digit."},
  committed: {"type": "number", "minimum": 0, "maximum": 1000000000.0, "description": "Supplied additional commitments excluding booked amounts. Copy every decimal digit and retain an explicit zero."},
  target: {"type": "number", "minimum": 0.001, "maximum": 1000000000.0, "description": "Supplied quota in the common unit. Copy every decimal digit because the renderer compares this amount with booked plus committed."},
};
export const systemInstruction = `Compare bookings and additional commitments with a quota on one scale. Use for quarterly teams, regions or contract periods measured in the same currency and unit. Supply a unit up to 12 characters and 2 to 4 rows in order, each with a distinct label up to 16 characters, booked and committed amounts from 0 to 1000000000, and a target from 0.001 to 1000000000. Bookings represent signed business. Commitments exclude amounts already booked. Copy booked, committed and target with every supplied decimal digit and retain explicit zeros. The renderer compares the exact amounts to determine the gap or excess. Never round, abbreviate or invent an amount. ${presentationInstruction("that names the bookings and quota periods")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 12},
    rows: { type: "array", minItems: 2, maxItems: 4, items: { type: "object", additionalProperties: false, properties: rowsFields, required: Object.keys(rowsFields) } },
  },
  required: ["unit", "rows"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const amounts = ["booked", "committed", "target"];
  const rows = requireList(input.rows, "rows", { min: fields.rows.minItems, max: fields.rows.maxItems, noun: "periods" }).map((item, i) => {
    const field = `rows[${i}]`;
    requireKnownFields(item, field, rowsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: rowsFields.label.maxLength }),
      ...Object.fromEntries(amounts.map((amount) => [amount, requiredNumber(item[amount], field + "." + amount, {
        min: rowsFields[amount].minimum, max: rowsFields[amount].maximum,
      })])),
    };
  });
  requireDistinctText(rows.map(({ label }) => label), "period labels");
  return { ...presentationText(input), unit, rows };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(parameters, measureText, options, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
