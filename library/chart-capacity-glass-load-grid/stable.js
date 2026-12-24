import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireIndex,
  requireKnownFields,
  requireList,
  requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { LoadGridBody, layoutLoadGrid } from "./chart-capacity-glass-load-grid.jsx";

export const id = "chart-capacity-glass-load-grid";
const LIMITS = Object.freeze({ rows: { min: 3, max: 6 }, columns: { min: 6, max: 12 }, row: 16, column: 8, unit: 12, heading: 16 });
const HEADINGS = Object.freeze(["valueLabel", "capacityLabel", "excessLabel", "totalLabel"]);

export const systemInstruction = `Show planned load against available capacity for a few resources across equal periods as a grid of projected glass boxes: each resource is a row, each period a column, every box is as tall as that period's capacity and a solid column inside it rises exactly to the booked amount on one common scale, so any amount above capacity rises past the lid in a warning tone. Suits team hours by week in a launch plan, machine hours by shift on a production line, nurse hours by ward and day, or consultant days by practice and month.
Name the rows, three to six resources, each 1 to ${LIMITS.row} characters, and the columns, six to twelve equal periods in time order, each 1 to ${LIMITS.column} characters; names within a list must differ. Give exactly one cell for every row and column crossing, each with a zero-based row and column (the first row is 0 and the first column is 0), value (the booked amount, zero or more) and capacity (the available amount for that resource in that period, more than zero). Every value and capacity shares one unit, given as unit (1 to ${LIMITS.unit} characters, such as h or person-days). Name the four headings in the request's terms, each 1 to ${LIMITS.heading} characters: valueLabel for the booked amount, capacityLabel for the available amount, excessLabel for the amount above capacity and totalLabel for each period's total across the rows. Numbers come only from the request; never invent, round, or estimate them, and keep the supplied order.
${presentationInstruction("that names the resources and the periods")}`;

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const cellProperties = {
  row: { type: "integer", minimum: 0, maximum: LIMITS.rows.max - 1 },
  column: { type: "integer", minimum: 0, maximum: LIMITS.columns.max - 1 },
  value: { type: "number", minimum: 0 },
  capacity: { type: "number", exclusiveMinimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    rows: { type: "array", minItems: LIMITS.rows.min, maxItems: LIMITS.rows.max, items: text(LIMITS.row) },
    columns: { type: "array", minItems: LIMITS.columns.min, maxItems: LIMITS.columns.max, items: text(LIMITS.column) },
    cells: {
      type: "array",
      minItems: LIMITS.rows.min * LIMITS.columns.min,
      maxItems: LIMITS.rows.max * LIMITS.columns.max,
      items: { type: "object", additionalProperties: false, properties: cellProperties, required: Object.keys(cellProperties) },
    },
    unit: text(LIMITS.unit),
    ...Object.fromEntries(HEADINGS.map((heading) => [heading, text(LIMITS.heading)])),
  },
  required: ["rows", "columns", "cells", "unit", ...HEADINGS],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validNames(value, field, limits, max) {
  const names = requireList(value, field, { ...limits, noun: field }).map((name, position) => requiredText(name, `${field}[${position}]`, { max }));
  requireDistinctText(names, field);
  return names;
}

function validCell(cell, field, rows, columns) {
  requireObject(cell, field);
  requireKnownFields(cell, field, cellProperties);
  if (!Number.isFinite(cell.value) || cell.value < 0) throw new TypeError(`${field}.value must be a finite number of zero or more`);
  if (!Number.isFinite(cell.capacity) || cell.capacity <= 0) throw new TypeError(`${field}.capacity must be a finite number above zero`);
  return { row: requireIndex(cell.row, `${field}.row`, rows), column: requireIndex(cell.column, `${field}.column`, columns), value: cell.value, capacity: cell.capacity };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rows = validNames(value.rows, "rows", LIMITS.rows, LIMITS.row);
  const columns = validNames(value.columns, "columns", LIMITS.columns, LIMITS.column);
  const crossings = rows.length * columns.length, places = new Set();
  const cells = requireList(value.cells, "cells", { min: crossings, max: crossings, noun: "cells (exactly one per row and column crossing)" }).map((cell, position) => {
    const valid = validCell(cell, `cells[${position}]`, rows.length, columns.length);
    const place = `${valid.row}:${valid.column}`;
    if (places.has(place)) throw new TypeError(`cells must sit at different crossings; row ${valid.row}, column ${valid.column} has more than one`);
    places.add(place);
    return valid;
  });
  const headings = Object.fromEntries(HEADINGS.map((heading) => [heading, requiredText(value[heading], heading, { max: LIMITS.heading })]));
  requireDistinctText(HEADINGS.map((heading) => headings[heading]), "valueLabel, capacityLabel, excessLabel and totalLabel");
  return { ...presentationText(value), rows, columns, cells, unit: requiredText(value.unit, "unit", { max: LIMITS.unit }), ...headings };
}

export function render({ title, subtext, ...grid }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutLoadGrid(grid, measureText, options, localize);
  return { body: React.createElement(LoadGridBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
