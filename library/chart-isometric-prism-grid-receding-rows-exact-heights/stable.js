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
  requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { PrismGridBody, layoutPrismGrid } from "./chart-isometric-prism-grid-receding-rows-exact-heights.jsx";

export const id = "chart-isometric-prism-grid-receding-rows-exact-heights";
const LIMITS = Object.freeze({ rows: { min: 2, max: 4 }, columns: { min: 3, max: 6 }, crossings: 20, row: 18, column: 12, prefix: 3, suffix: 12 });

export const systemInstruction = `Show one nonnegative measure broken down by two lists as a grid of projected square prisms on one shared floor: every row and column crossing stands as a prism of the same footprint whose height is exactly proportional to its value from a common zero, the rows stepping back one behind another and each column's prisms climbing back in its own lane, with every exact value above its prism. Suits revenue by region and quarter, usage by team and month, tickets by channel and weekday or orders by store and product line.
Name the rows, two to four, each 1 to ${LIMITS.row} characters, and the columns, three to six, each 1 to ${LIMITS.column} characters, with at most ${LIMITS.crossings} crossings in all (four rows take at most five columns); names within a list must differ. Give one cell per crossing that has data, each with a zero-based row and column (the first row is 0 and the first column is 0) and one finite value of zero or more; leave a crossing without data out, never add a value to fill it, and keep a supplied zero as 0. All values are one quantity in one unit. Optional prefix of 1 to ${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1 to ${LIMITS.suffix} characters is the supplied common unit or magnitude, such as %, k, or hours; they are stated once in a key. Keep the supplied order and values exactly; never sort without an explicit request, invent, round, or estimate numbers.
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
    prefix: text(LIMITS.prefix),
    suffix: text(LIMITS.suffix),
    rows: { type: "array", minItems: LIMITS.rows.min, maxItems: LIMITS.rows.max, items: text(LIMITS.row) },
    columns: { type: "array", minItems: LIMITS.columns.min, maxItems: LIMITS.columns.max, items: text(LIMITS.column) },
    cells: {
      type: "array",
      minItems: 1,
      maxItems: LIMITS.crossings,
      items: { type: "object", additionalProperties: false, properties: cellProperties, required: Object.keys(cellProperties) },
    },
  },
  required: ["rows", "columns", "cells"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validHeaders(value, field, limits, max) {
  const labels = requireList(value, field, { ...limits, noun: field }).map((label, position) => requiredText(label, `${field}[${position}]`, { max }));
  requireDistinctText(labels, field);
  return labels;
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rows = validHeaders(value.rows, "rows", LIMITS.rows, LIMITS.row), columns = validHeaders(value.columns, "columns", LIMITS.columns, LIMITS.column);
  if (rows.length * columns.length > LIMITS.crossings) throw new TypeError(`rows and columns must make at most ${LIMITS.crossings} crossings; ${rows.length} rows take at most ${Math.floor(LIMITS.crossings / rows.length)} columns`);
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix }), suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const places = new Set();
  const cells = requireList(value.cells, "cells", { min: 1, max: rows.length * columns.length, noun: "cells (at most one per row and column crossing)" }).map((cell, position) => {
    const field = `cells[${position}]`;
    requireObject(cell, field);
    requireKnownFields(cell, field, cellProperties);
    if (!Number.isFinite(cell.value) || cell.value < 0) throw new TypeError(`${field}.value must be a finite number of zero or more`);
    const valid = { row: requireIndex(cell.row, `${field}.row`, rows.length), column: requireIndex(cell.column, `${field}.column`, columns.length), value: cell.value };
    const place = `${valid.row}:${valid.column}`;
    if (places.has(place)) throw new TypeError(`cells must sit at different crossings; row ${valid.row}, column ${valid.column} has more than one`);
    places.add(place);
    return valid;
  });
  return { ...presentationText(value), ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), rows, columns, cells };
}

export function render({ title, subtext, ...grid }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPrismGrid(grid, measureText, options, localize);
  return { body: React.createElement(PrismGridBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
