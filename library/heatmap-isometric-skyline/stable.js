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
import { SkylineBody, layoutSkyline } from "./heatmap-isometric-skyline.jsx";

export const id = "heatmap-isometric-skyline";
const LIMITS = Object.freeze({ rows: { min: 2, max: 6 }, columns: { min: 2, max: 7 }, row: 12, column: 12 });

export const systemInstruction = `Show how one nonnegative measure varies across two short ordered lists as a heatmap built of projected square prisms on one shared plinth: every row and column crossing stands as a prism whose height is exactly proportional to its value from a common zero and whose shade deepens with the value, so peaks and dips read at once, with each exact value on its prism's roof. Suits support tickets by weekday and time of day, store visits by day and hour, energy use by month and daypart or defects by line and shift.
Name the rows, two to six, each 1 to ${LIMITS.row} characters, and the columns, two to seven, each 1 to ${LIMITS.column} characters; names within a list must differ. Give exactly one cell for every row and column crossing, each with a zero-based row and column (the first row is 0 and the first column is 0) and one finite value of zero or more. All values are one quantity in one unit; shade shows size only, never good or bad. Keep the supplied order and values exactly; never sort, invent, round, or estimate numbers.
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
    rows: { type: "array", minItems: LIMITS.rows.min, maxItems: LIMITS.rows.max, items: text(LIMITS.row) },
    columns: { type: "array", minItems: LIMITS.columns.min, maxItems: LIMITS.columns.max, items: text(LIMITS.column) },
    cells: {
      type: "array",
      minItems: LIMITS.rows.min * LIMITS.columns.min,
      maxItems: LIMITS.rows.max * LIMITS.columns.max,
      items: { type: "object", additionalProperties: false, properties: cellProperties, required: Object.keys(cellProperties) },
    },
  },
  required: ["rows", "columns", "cells"],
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

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rows = validHeaders(value.rows, "rows", LIMITS.rows, LIMITS.row), columns = validHeaders(value.columns, "columns", LIMITS.columns, LIMITS.column);
  const crossings = rows.length * columns.length;
  const places = new Set();
  const cells = requireList(value.cells, "cells", { min: crossings, max: crossings, noun: "cells (exactly one per row and column crossing)" }).map((cell, position) => {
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
  return { ...presentationText(value), rows, columns, cells };
}

export function render({ title, subtext, ...grid }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSkyline(grid, measureText, options, localize);
  return { body: React.createElement(SkylineBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
