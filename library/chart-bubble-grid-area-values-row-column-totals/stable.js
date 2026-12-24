import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireIndex,
  requireKnownFields,
  requireList,
  requiredNumber,
  requiredText,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { BubbleGridBody, layoutBubbleGrid } from "./chart-bubble-grid-area-values-row-column-totals.jsx";

export const id = "chart-bubble-grid-area-values-row-column-totals";

const LIMITS = Object.freeze({ columns: { min: 2, max: 12 }, rows: { min: 2, max: 8 }, column: 12, row: 24, axis: 24, prefix: 3, suffix: 12 });

export const systemInstruction = `Show one nonnegative measure broken down by two lists as a grid of circles: each row and column crossing holds a circle whose area is proportional to its value on one shared scale, with exact totals for every complete row and column, such as leads by channel and month, feature usage by customer segment, skills by team, or orders by store and weekday.
rowAxis names what the rows list and columnAxis what the columns list, each 1 to ${LIMITS.axis} characters. Name the rows down the side, two to eight, each 1 to ${LIMITS.row} characters, and the columns along the top, two to twelve, each 1 to ${LIMITS.column} characters; names within a list must differ. Give one cell for each crossing that has a supplied value, each with a zero-based row and column (the first row is 0 and the first column is 0) and one finite value of zero or more; leave out a crossing whose value the request does not supply, and never fill it in. All values are one additive quantity in one unit; the drawing computes every total, so never supply totals. Optional prefix of 1 to ${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1 to ${LIMITS.suffix} characters is the supplied common unit or magnitude, such as %, k, or hours. Circle size shows amount only, never good or bad. Keep the supplied order and values exactly; never invent, round, or estimate numbers.
${presentationInstruction("that names the measure")}`;

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const cellProperties = {
  row: { type: "integer", minimum: 0, maximum: LIMITS.rows.max - 1 },
  column: { type: "integer", minimum: 0, maximum: LIMITS.columns.max - 1 },
  value: { type: "number", minimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    rowAxis: text(LIMITS.axis),
    columnAxis: text(LIMITS.axis),
    prefix: text(LIMITS.prefix),
    suffix: text(LIMITS.suffix),
    rows: { type: "array", minItems: LIMITS.rows.min, maxItems: LIMITS.rows.max, items: text(LIMITS.row) },
    columns: { type: "array", minItems: LIMITS.columns.min, maxItems: LIMITS.columns.max, items: text(LIMITS.column) },
    cells: {
      type: "array",
      minItems: 1,
      maxItems: LIMITS.rows.max * LIMITS.columns.max,
      items: { type: "object", additionalProperties: false, properties: cellProperties, required: Object.keys(cellProperties) },
    },
  },
  required: ["rowAxis", "columnAxis", "rows", "columns", "cells"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validHeaders(value, field, limits, max) {
  const labels = requireList(value, field, { ...limits, noun: field }).map((label, position) => requiredText(label, `${field}[${position}]`, { max }));
  requireDistinctText(labels, field);
  return labels;
}

function requireFiniteTotals(rows, columns, cells) {
  const totals = [
    ...rows.map((_, row) => sumAmounts(cells.filter((cell) => cell.row === row).map((cell) => cell.value).concat(0))),
    ...columns.map((_, column) => sumAmounts(cells.filter((cell) => cell.column === column).map((cell) => cell.value).concat(0))),
    sumAmounts(cells.map((cell) => cell.value)),
  ];
  if (!totals.every(Number.isFinite)) throw new TypeError("cells must sum to finite row, column and grand totals");
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rows = validHeaders(value.rows, "rows", LIMITS.rows, LIMITS.row), columns = validHeaders(value.columns, "columns", LIMITS.columns, LIMITS.column);
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix }), suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const places = new Set();
  const cells = requireList(value.cells, "cells", { min: 1, max: rows.length * columns.length, noun: "cells (at most one per row and column crossing)" }).map((cell, position) => {
    const field = `cells[${position}]`;
    requireKnownFields(cell, field, cellProperties);
    const valid = { row: requireIndex(cell.row, `${field}.row`, rows.length), column: requireIndex(cell.column, `${field}.column`, columns.length), value: requiredNumber(cell.value, `${field}.value`, { min: 0 }) };
    const place = `${valid.row}:${valid.column}`;
    if (places.has(place)) throw new TypeError(`cells must give each crossing at most once; row ${valid.row}, column ${valid.column} has more than one`);
    places.add(place);
    return valid;
  });
  requireFiniteTotals(rows, columns, cells);
  return {
    ...presentationText(value),
    rowAxis: requiredText(value.rowAxis, "rowAxis", { max: LIMITS.axis }),
    columnAxis: requiredText(value.columnAxis, "columnAxis", { max: LIMITS.axis }),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
    rows,
    columns,
    cells,
  };
}

export function render({ title, subtext, ...grid }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBubbleGrid(grid, measureText, options, localize);
  return { body: React.createElement(BubbleGridBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
