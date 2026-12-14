import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText,
  requireAllOrNone, requireChoice, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { FeatureTableBody, layoutFeatureTable } from "./feature-table-raised-column-marks.jsx";

export const id = "feature-table-raised-column-marks";
const LIMITS = Object.freeze({ minColumns: 2, maxColumns: 4, minRows: 3, maxRows: 12, groups: 4, name: 24, description: 32, group: 24, feature: 48, text: 20, label: 16, partialLabel: 32 });
const CELL_KINDS = Object.freeze(["check", "partial", "dash", "text"]);

export const systemInstruction = `Compare plans, products, tools, or tiers feature by feature in a table with an optional raised recommendation column.
Give columns as two to four options, each with name up to 24 characters and optional description up to 32 characters, such as an audience or a supplied price.
Give rows as three to twelve features, each with feature up to 48 characters. Optional group labels up to 24 characters appear on every row or none; use at most four groups and keep each group's rows consecutive.
Give cells as a flat list, exactly one for every row and column combination. Each cell names its zero-based row and column index. Its kind is check when the feature is included, partial when included with limits, dash when absent, or text for an amount or named value. Supply text up to 20 characters exactly when kind is text. Do not nest cells inside rows.
Give partialLabel, up to 32 characters, exactly when some cell is partial: it says what partial means here, such as Limited or Paid add-on, and appears as the key to that mark.
Give highlight only when the request explicitly recommends a column, with its zero-based column index and a label up to 16 characters. Never infer a recommendation or popularity. Use supplied facts and specific knowledge of the options, but never invent numbers, amounts, percentages, prices, or dates.
${presentationInstruction("that names the comparison")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    columns: { type: "array", minItems: LIMITS.minColumns, maxItems: LIMITS.maxColumns, items: { type: "object", properties: {
      name: { type: "string", maxLength: LIMITS.name }, description: { type: "string", maxLength: LIMITS.description },
    }, required: ["name"] } },
    rows: { type: "array", minItems: LIMITS.minRows, maxItems: LIMITS.maxRows, items: { type: "object", properties: {
      feature: { type: "string", maxLength: LIMITS.feature }, group: { type: "string", maxLength: LIMITS.group },
    }, required: ["feature"] } },
    cells: { type: "array", minItems: LIMITS.minColumns * LIMITS.minRows, maxItems: LIMITS.maxColumns * LIMITS.maxRows, items: { type: "object", properties: {
      row: { type: "integer", minimum: 0, maximum: LIMITS.maxRows - 1 },
      column: { type: "integer", minimum: 0, maximum: LIMITS.maxColumns - 1 },
      kind: { type: "string", enum: CELL_KINDS }, text: { type: "string", maxLength: LIMITS.text },
    }, required: ["row", "column", "kind"] } },
    partialLabel: { type: "string", maxLength: LIMITS.partialLabel },
    highlight: { type: "object", properties: {
      column: { type: "integer", minimum: 0, maximum: LIMITS.maxColumns - 1 }, label: { type: "string", maxLength: LIMITS.label },
    }, required: ["column", "label"] },
  },
  required: ["columns", "rows", "cells"],
};

export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !["cardFill", "colors", "palette"].includes(name))),
  iconSize: { ...DESIGN_STYLE_OPTIONS.iconSize, default: "md" },
  accent: { type: "color", label: "Accent", optional: true },
};

function validIndex(value, count, field) {
  if (!Number.isInteger(value) || value < 0 || value >= count) throw new TypeError(`${field} must be an index from 0 to ${count - 1}`);
  return value;
}

function validColumns(columns) {
  requireList(columns, "columns", { min: LIMITS.minColumns, max: LIMITS.maxColumns, noun: "options" });
  const valid = columns.map((column, index) => {
    const field = `columns[${index}]`;
    requireObject(column, field);
    const description = optionalText(column.description, `${field}.description`, { max: LIMITS.description });
    return { name: requiredText(column.name, `${field}.name`, { max: LIMITS.name }), ...(description !== undefined && { description }) };
  });
  if (new Set(valid.map((column) => column.name)).size !== valid.length) throw new TypeError("Column names must be distinct");
  return valid;
}

function validRows(rows) {
  requireList(rows, "rows", { min: LIMITS.minRows, max: LIMITS.maxRows, noun: "features" });
  const valid = rows.map((row, index) => {
    const field = `rows[${index}]`;
    requireObject(row, field);
    const group = optionalText(row.group, `${field}.group`, { max: LIMITS.group });
    return { feature: requiredText(row.feature, `${field}.feature`, { max: LIMITS.feature }), ...(group !== undefined && { group }) };
  });
  requireAllOrNone(valid, "group", "Give every row a group, or no row");
  const groups = valid.map((row) => row.group).filter((group, index, all) => index === 0 || group !== all[index - 1]);
  if (groups.length > LIMITS.groups || new Set(groups).size !== groups.length) throw new TypeError("Use at most four groups and keep every group's rows together");
  if (new Set(valid.map((row) => `${row.group || ""}\0${row.feature}`)).size !== valid.length) throw new TypeError("Feature names must be distinct within each group");
  return valid;
}

function validCells(cells, rowCount, columnCount) {
  requireList(cells, "cells", { min: rowCount * columnCount, max: rowCount * columnCount, noun: "cells, one per row and column" });
  const seen = new Set();
  return cells.map((cell, index) => {
    const field = `cells[${index}]`;
    requireObject(cell, field);
    const row = validIndex(cell.row, rowCount, `${field}.row`);
    const column = validIndex(cell.column, columnCount, `${field}.column`);
    const key = `${row}:${column}`;
    if (seen.has(key)) throw new TypeError(`${field} duplicates row ${row}, column ${column}`);
    seen.add(key);
    const kind = requireChoice(cell.kind, `${field}.kind`, CELL_KINDS);
    if (kind !== "text" && cell.text !== undefined) throw new TypeError(`${field}.text is allowed only when kind is text`);
    return { row, column, kind, ...(kind === "text" && { text: requiredText(cell.text, `${field}.text`, { max: LIMITS.text }) }) };
  });
}

export function validate(value) {
  requireObject(value, "parameters");
  const columns = validColumns(value.columns);
  const rows = validRows(value.rows);
  const cells = validCells(value.cells, rows.length, columns.length);
  const partialLabel = optionalText(value.partialLabel, "partialLabel", { max: LIMITS.partialLabel });
  if (cells.some((cell) => cell.kind === "partial") !== (partialLabel !== undefined)) throw new TypeError("Give partialLabel exactly when some cell is partial");
  let highlight;
  if (value.highlight !== undefined) {
    requireObject(value.highlight, "highlight");
    highlight = { column: validIndex(value.highlight.column, columns.length, "highlight.column"), label: requiredText(value.highlight.label, "highlight.label", { max: LIMITS.label }) };
  }
  return { ...presentationText(value), columns, rows, cells, ...(partialLabel !== undefined && { partialLabel }), ...(highlight && { highlight }) };
}

export function render({ title, subtext, columns, rows, cells, partialLabel, highlight }, { measureText, options }) {
  const grid = rows.map((row) => ({ ...row, cells: Array(columns.length) }));
  for (const cell of cells) grid[cell.row].cells[cell.column] = cell;
  const layout = layoutFeatureTable({ columns, rows: grid, partialLabel, highlight }, measureText, options);
  return { body: React.createElement(FeatureTableBody, { highlight, layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
