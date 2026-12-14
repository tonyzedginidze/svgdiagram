import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { DataTableBody, layoutDataTable } from "./table-data-header-aligned-columns.jsx";

export const id = "table-data-header-aligned-columns";

const KINDS = Object.freeze(["text", "number"]);
const LIMITS = Object.freeze({ columns: { min: 2, max: 6 }, rows: { min: 2, max: 12 }, label: 16, value: 24 });

export const systemInstruction = `Show a data table: two to twelve rows of plain values under two to six columns, such as sales by region and quarter, a price list, specifications, or test results.
Give two to six columns, each with a label of 1 to 16 characters and a kind: text for words and codes, or number for counts, amounts, percentages, and other figures, which are aligned to the right. The first column names each row, so its kind is text. Give two to twelve rows, each with one value of 1 to 24 characters per column, in column order. Preserve the supplied row and column order. Write every value exactly as the request gives it, including leading zeros, decimal places, currency signs, units, inequalities, and supplied missing-value markers; never reformat values to make them uniform. Add a footer, one value of 1 to 24 characters per column, only when the request supplies a closing row such as totals; its first value names the row, such as Total. Never calculate, round, or invent figures.
${presentationInstruction("that names the table")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    columns: {
      type: "array",
      minItems: LIMITS.columns.min,
      maxItems: LIMITS.columns.max,
      items: {
        type: "object",
        properties: { label: { type: "string", minLength: 1, maxLength: LIMITS.label }, kind: { type: "string", enum: KINDS } },
        required: ["label", "kind"],
      },
    },
    rows: {
      type: "array",
      minItems: LIMITS.rows.min,
      maxItems: LIMITS.rows.max,
      items: {
        type: "object",
        properties: { values: { type: "array", minItems: LIMITS.columns.min, maxItems: LIMITS.columns.max, items: { type: "string", minLength: 1, maxLength: LIMITS.value } } },
        required: ["values"],
      },
    },
    footer: { type: "array", minItems: LIMITS.columns.min, maxItems: LIMITS.columns.max, items: { type: "string", minLength: 1, maxLength: LIMITS.value } },
  },
  required: ["columns", "rows"],
};

const TABLE_OPTIONS = ["cardShape", "cardFill", "borderWeight", "shadow", "typography", "spacing", "finish"];
export const options = {
  ...Object.fromEntries(TABLE_OPTIONS.map(key => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validColumns(columns) {
  requireList(columns, "columns", { ...LIMITS.columns, noun: "columns" });
  const valid = columns.map((column, index) => {
    const field = `columns[${index}]`;
    requireObject(column, field);
    return { label: requiredText(column.label, `${field}.label`, { max: LIMITS.label }), kind: requireChoice(column.kind, `${field}.kind`, KINDS) };
  });
  if (valid[0].kind !== "text") throw new TypeError("columns[0].kind must be text: the first column names each row");
  return valid;
}

function validValues(values, field, count) {
  requireList(values, field, { min: count, max: count, noun: "values, one per column" });
  return values.map((value, index) => requiredText(value, `${field}[${index}]`, { max: LIMITS.value }));
}

export function validate(value) {
  requireObject(value, "parameters");
  const columns = validColumns(value.columns);
  requireList(value.rows, "rows", { ...LIMITS.rows, noun: "rows" });
  const rows = value.rows.map((row, index) => ({ values: validValues(requireObject(row, `rows[${index}]`).values, `rows[${index}].values`, columns.length) }));
  const footer = value.footer === undefined ? undefined : validValues(value.footer, "footer", columns.length);
  return { ...presentationText(value), columns, rows, ...(footer !== undefined && { footer }) };
}

export function render({ title, subtext, columns, rows, footer }, { measureText, options }) {
  const layout = layoutDataTable({ columns, rows, footer }, measureText, options);
  return {
    body: React.createElement(DataTableBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
