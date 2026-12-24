import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./hospitality-group-displacement.jsx";

export const id = "hospitality-group-displacement";
const rowsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 16},
  demand: {"type": "integer", "minimum": 0, "maximum": 200},
  quantity: {"type": "integer", "minimum": 0, "maximum": 80},
  transientRate: {"type": "number", "minimum": 0, "maximum": 10000},
  groupRate: {"type": "number", "minimum": 0, "maximum": 10000},
};
export const systemInstruction = `Compare a proposed hotel, residence, or lodging block against expected transient stays. Give one monetary unit up to nine characters and common sellable capacity from 5 to 80 whole rooms. Give two to seven nights as rows with distinct labels up to 16 characters, whole transient demand from 0 to 200, and a whole group quantity from zero through capacity, positive on at least one night. For each night give transientRate and groupRate from 0 to 10,000 as net contribution per occupied room after variable costs. Group bookings use spare rooms first and take displaced demand only once. Use supplied figures, with no invented ancillary income or stay-through effects. ${presentationInstruction("that names the lodging decision")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 9},
    capacity: {"type": "integer", "minimum": 5, "maximum": 80},
    rows: { type: "array", minItems: 2, maxItems: 7, items: { type: "object", additionalProperties: false, properties: rowsFields, required: Object.keys(rowsFields) } },
  },
  required: ["unit", "capacity", "rows"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const unit = requiredText(input.unit, "unit", { max: 9 });
  const capacity = requiredNumber(input.capacity, "capacity", { min: 5, max: 80, integer: true });
  const rows = requireList(input.rows, "rows", { min: 2, max: 7, noun: "rows" }).map((item, i) => {
    const field = `rows[${i}]`;
    requireKnownFields(item, field, rowsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 16 }),
      demand: requiredNumber(item.demand, field + ".demand", { min: 0, max: 200, integer: true }),
      quantity: requiredNumber(item.quantity, field + ".quantity", { min: 0, max: 80, integer: true }),
      transientRate: requiredNumber(item.transientRate, field + ".transientRate", { min: 0, max: 10000 }),
      groupRate: requiredNumber(item.groupRate, field + ".groupRate", { min: 0, max: 10000 }),
    };
  });
  requireDistinctText(rows.map(item => item.label), "rows labels");

  if(rows.some(r=>r.quantity>capacity)||!rows.some(r=>r.quantity>0)) throw new TypeError("the proposed group must use some rooms and fit the hotel on every night");
  return { ...presentationText(input), unit, capacity, rows };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(parameters, measureText, options, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
