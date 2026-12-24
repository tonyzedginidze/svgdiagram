import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { layoutTicketedAuditorium, TicketedAuditoriumBody } from "./events-ticketed-auditorium.jsx";

export const id = "events-ticketed-auditorium";
const LIMITS = { classLabel: 19, rowLabel: 6, unit: 8, price: 1000000, classes: 5, rows: 15, side: 10, center: 16 };
const classesFields = {
  label: {"type": "string", "minLength": 1, "maxLength": LIMITS.classLabel},
  price: {"type": "number", "minimum": 0, "maximum": LIMITS.price},
};
const rowsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": LIMITS.rowLabel},
  group: {"type": "string", "minLength": 1, "maxLength": LIMITS.classLabel},
  sideSeats: {"type": "integer", "minimum": 0, "maximum": LIMITS.side},
  centerSeats: {"type": "integer", "minimum": 0, "maximum": LIMITS.center},
};
export const systemInstruction = `Show a priced auditorium seating plan with a class inventory ledger and gross sellout value. It suits theaters, lectures and reserved-seating events with a central block and matching side blocks. Give the common currency unit (up to ${LIMITS.unit} characters). Supply 1–${LIMITS.classes} ticket classes with exact distinct labels up to ${LIMITS.classLabel} characters and supplied prices from 0 to ${LIMITS.price} per seat, including 0 for an explicitly free class. Supply 1–${LIMITS.rows} rows in front-to-back order. Each row has a distinct exact label up to ${LIMITS.rowLabel} characters, group exactly naming its class, sideSeats (0–${LIMITS.side} seats in each equal side block), and centerSeats (0–${LIMITS.center}). Each row has at least one seat and every class is used. Seat positions are schematic and row inventory is exact. Never invent seating blocks, names, prices, conversions, discounts or fees. The total is derived from supplied seats and face prices only. ${presentationInstruction("that names the ticketed event")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": LIMITS.unit},
    classes: { type: "array", minItems: 1, maxItems: LIMITS.classes, items: { type: "object", additionalProperties: false, properties: classesFields, required: Object.keys(classesFields) } },
    rows: { type: "array", minItems: 1, maxItems: LIMITS.rows, items: { type: "object", additionalProperties: false, properties: rowsFields, required: Object.keys(rowsFields) } },
  },
  required: ["unit", "classes", "rows"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const unit = requiredText(input.unit, "unit", { max: LIMITS.unit });
  const classes = requireList(input.classes, "classes", { min: 1, max: LIMITS.classes, noun: "classes" }).map((item, i) => {
    const field = `classes[${i}]`;
    requireKnownFields(item, field, classesFields);
    return {
      label: requiredExactText(item.label, field + ".label", { max: LIMITS.classLabel }),
      price: requiredNumber(item.price, field + ".price", { min: 0, max: LIMITS.price }),
    };
  });

  const rows = requireList(input.rows, "rows", { min: 1, max: LIMITS.rows, noun: "rows" }).map((item, i) => {
    const field = `rows[${i}]`;
    requireKnownFields(item, field, rowsFields);
    return {
      label: requiredExactText(item.label, field + ".label", { max: LIMITS.rowLabel }),
      group: requiredExactText(item.group, field + ".group", { max: LIMITS.classLabel }),
      sideSeats: requiredNumber(item.sideSeats, field + ".sideSeats", { min: 0, max: LIMITS.side, integer: true }),
      centerSeats: requiredNumber(item.centerSeats, field + ".centerSeats", { min: 0, max: LIMITS.center, integer: true }),
    };
  });
  const classNames = new Set(classes.map(({ label }) => label));
  if (classNames.size !== classes.length) throw new TypeError("Ticket class labels must be unique exact names");
  if (new Set(rows.map(({ label }) => label)).size !== rows.length) {
    throw new TypeError("Row labels must be unique exact names");
  }
  const used = new Set();
  for (const { label, group, sideSeats, centerSeats } of rows) {
    if (!classNames.has(group)) throw new TypeError(`Row ${label} must name an exact supplied ticket class`);
    if (sideSeats + centerSeats === 0) throw new TypeError(`Row ${label} must have at least one seat`);
    used.add(group);
  }
  if (used.size !== classes.length) throw new TypeError("Every ticket class must be used by at least one supplied row");
  return { ...presentationText(input), unit, classes, rows };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTicketedAuditorium(parameters, measureText, options, localize);
  return { body: React.createElement(TicketedAuditoriumBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
