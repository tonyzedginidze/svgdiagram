import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireIndex,
  requireList,
  requireObject,
  requiredText,
  optionalUnit,
} from "svgdiagram-ai/kit";
import { HeatmapBody, layoutHeatmap } from "./heatmap-grid-intensity-cells.jsx";

export const id = "heatmap-grid-intensity-cells";

const LIMITS = Object.freeze({ columns: { min: 2, max: 12 }, rows: { min: 2, max: 10 }, cells: { min: 1, max: 120 }, column: 10, row: 24, prefix: 3, suffix: 12 });

export const systemInstruction = `Show how one measure varies across two lists as a heatmap: each crossing is a tile whose shade follows its value, such as retention by signup week, activity by weekday and hour, or defects by team and month.
Name the columns across the top, two to twelve, each 1 to ${LIMITS.column} characters (such as Jan or 2026-03-02), and the rows down the side, two to ten, each 1 to ${LIMITS.row} characters; names within a list must differ. Give one to one hundred twenty cells. Each cell has a zero-based row and column (the first row is 0 and the first column is 0) and one finite numeric value. All values are one quantity in one unit; the lowest value is drawn palest and the highest strongest, so shade shows size only, never good or bad. Put at most one cell in each crossing, and leave a crossing without data out, so never add a value to fill it; equal values are valid, including an all-zero grid. When every observed value is equal, the drawing uses one shade and a single-value key; missing crossings remain distinct. Optional prefix of 1 to ${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1 to ${LIMITS.suffix} characters is the supplied common unit or magnitude, such as %, k, or min. Keep the supplied order and values exactly; never invent, round, or estimate numbers.
${presentationInstruction("that names the measure")}`;

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: text(LIMITS.prefix),
    suffix: text(LIMITS.suffix),
    columns: { type: "array", minItems: LIMITS.columns.min, maxItems: LIMITS.columns.max, items: text(LIMITS.column) },
    rows: { type: "array", minItems: LIMITS.rows.min, maxItems: LIMITS.rows.max, items: text(LIMITS.row) },
    cells: {
      type: "array",
      minItems: LIMITS.cells.min,
      maxItems: LIMITS.cells.max,
      items: {
        type: "object",
        properties: { row: { type: "integer", minimum: 0, maximum: LIMITS.rows.max - 1 }, column: { type: "integer", minimum: 0, maximum: LIMITS.columns.max - 1 }, value: { type: "number" } },
        required: ["row", "column", "value"],
      },
    },
  },
  required: ["columns", "rows", "cells"],
};

export const options = {
  ...Object.fromEntries(["cardShape", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validHeaders(value, field, limits, max) {
  requireList(value, field, { ...limits, noun: field });
  const labels = value.map((label, position) => requiredText(label, `${field}[${position}]`, { max }));
  requireDistinctText(labels, field);
  return labels;
}

export function validate(value) {
  requireObject(value, "parameters");
  const columns = validHeaders(value.columns, "columns", LIMITS.columns, LIMITS.column), rows = validHeaders(value.rows, "rows", LIMITS.rows, LIMITS.row);
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix }), suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  requireList(value.cells, "cells", { ...LIMITS.cells, noun: "cells" });
  const places = new Set();
  const cells = value.cells.map((cell, position) => {
    const field = `cells[${position}]`;
    requireObject(cell, field);
    if (!Number.isFinite(cell.value)) throw new TypeError(`${field}.value must be a finite number`);
    const valid = { row: requireIndex(cell.row, `${field}.row`, rows.length), column: requireIndex(cell.column, `${field}.column`, columns.length), value: cell.value };
    const place = `${valid.row}:${valid.column}`;
    if (places.has(place)) throw new TypeError(`cells must sit at different crossings; row ${valid.row}, column ${valid.column} has more than one`);
    places.add(place);
    return valid;
  });
  return { ...presentationText(value), ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), columns, rows, cells };
}

export function render({ title, subtext, ...grid }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutHeatmap(grid, measureText, options, localize);
  return { body: React.createElement(HeatmapBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
