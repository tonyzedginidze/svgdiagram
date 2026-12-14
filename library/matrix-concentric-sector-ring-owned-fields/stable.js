import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requiredText,
  requireDistinctText,
  requireIndex,
} from "svgdiagram-ai/kit";
import {
  Body,
  layoutDiagram,
} from "./matrix-concentric-sector-ring-owned-fields.jsx";
export const id = "matrix-concentric-sector-ring-owned-fields";
export const systemInstruction =
  "Show two to four named rows and two to four named columns, with names up to 18 characters. Center is up to 24 characters and every cell label up to 20 characters. Rows are concentric rings from inner to outer; columns are equal sectors. Provide every row/column intersection once as a cell with zero-based row and column and a concise label. Center names their shared subject. Keep all wording supplied or informatively grounded; never invent amounts. Geometry is categorical, not quantitative." +
  " " +
  presentationInstruction("that names the subject");
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    center: { type: "string", minLength: 1, maxLength: 24 },
    rows: {
      type: "array",
      minItems: 2,
      maxItems: 4,
      items: {
        type: "object",
        additionalProperties: false,
        properties: { name: { type: "string", minLength: 1, maxLength: 18 } },
        required: ["name"],
      },
    },
    columns: {
      type: "array",
      minItems: 2,
      maxItems: 4,
      items: {
        type: "object",
        additionalProperties: false,
        properties: { name: { type: "string", minLength: 1, maxLength: 18 } },
        required: ["name"],
      },
    },
    cells: {
      type: "array",
      minItems: 4,
      maxItems: 16,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          row: { type: "integer", minimum: 0, maximum: 3 },
          column: { type: "integer", minimum: 0, maximum: 3 },
          label: { type: "string", minLength: 1, maxLength: 20 },
        },
        required: ["row", "column", "label"],
      },
    },
  },
  required: ["center", "rows", "columns", "cells"],
};
responseSchema.properties = {
  ...STABLE_RESPONSE_PROPERTIES,
  ...responseSchema.properties,
};
export const options = {
  ...Object.fromEntries(
    ["typography", "colors", "palette"].map((key) => [
      key,
      DESIGN_STYLE_OPTIONS[key],
    ]),
  ),
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const named = (key) =>
    requireList(value[key], key, { min: 2, max: 4, noun: "records" }).map(
      (v, i) => {
        requireKnownFields(v, `${key}[${i}]`, { name: true });
        return { name: requiredText(v.name, `${key}[${i}].name`, { max: 18 }) };
      },
    );
  const rows = named("rows"),
    columns = named("columns");
  requireDistinctText(
    rows.map((v) => v.name),
    "rows",
  );
  requireDistinctText(
    columns.map((v) => v.name),
    "columns",
  );
  const cells = requireList(value.cells, "cells", {
    min: rows.length * columns.length,
    max: rows.length * columns.length,
    noun: "records",
  }).map((v, i) => {
    requireKnownFields(v, `cells[${i}]`, {
      row: true,
      column: true,
      label: true,
    });
    return {
      row: requireIndex(v.row, `cells[${i}].row`, rows.length),
      column: requireIndex(v.column, `cells[${i}].column`, columns.length),
      label: requiredText(v.label, `cells[${i}].label`, { max: 20 }),
    };
  });
  if (
    new Set(cells.map((v) => `${v.row}:${v.column}`)).size !==
    rows.length * columns.length
  )
    throw new TypeError("Every intersection must appear exactly once");
  return {
    ...presentationText(value),
    center: requiredText(value.center, "center", { max: 24 }),
    rows,
    columns,
    cells,
  };
}
export function render(parameters, { measureText, options }) {
  const layout = layoutDiagram(parameters, measureText, options);
  return {
    body: React.createElement(Body, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}
export default {
  id,
  systemInstruction,
  responseSchema,
  options,
  validate,
  render,
};
