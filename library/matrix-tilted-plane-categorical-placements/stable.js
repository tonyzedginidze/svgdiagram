import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requiredText,
  requireIndex,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import {
  layoutDiagram,
  DiagramBody,
} from "./matrix-tilted-plane-categorical-placements.jsx";

export const id = "matrix-tilted-plane-categorical-placements";

const properties = {
  rowAxis: {
    type: "string",
    minLength: 1,
    maxLength: 24,
  },
  columnAxis: {
    type: "string",
    minLength: 1,
    maxLength: 24,
  },
  rows: {
    type: "array",
    minItems: 2,
    maxItems: 2,
    items: {
      type: "object",
      additionalProperties: false,
      properties: {
        name: {
          type: "string",
          minLength: 1,
          maxLength: 18,
        },
      },
      required: ["name"],
    },
  },
  columns: {
    type: "array",
    minItems: 2,
    maxItems: 2,
    items: {
      type: "object",
      additionalProperties: false,
      properties: {
        name: {
          type: "string",
          minLength: 1,
          maxLength: 18,
        },
      },
      required: ["name"],
    },
  },
  entries: {
    type: "array",
    minItems: 2,
    maxItems: 6,
    items: {
      type: "object",
      additionalProperties: false,
      properties: {
        row: {
          type: "integer",
          minimum: 0,
          maximum: 1,
        },
        column: {
          type: "integer",
          minimum: 0,
          maximum: 1,
        },
        label: {
          type: "string",
          minLength: 1,
          maxLength: 28,
        },
      },
      required: ["row", "column", "label"],
    },
  },
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties },
  required: ["rowAxis", "columnAxis", "rows", "columns", "entries"],
};
export const systemInstruction =
  "Show two named categorical row groups and two named categorical column groups, in supplied order. rowAxis and columnAxis are 1\u201324 characters; each category name 1\u201318. Supply 2\u20136 entries, each with zero-based row/column 0 or 1 and label 1\u201328. At most two entries occupy one cell. Preserve each exact category placement; tilt does not change membership. No numeric scores, ordering within a cell, or quantities may be inferred." +
  " " +
  presentationInstruction("that names the subject");
export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Composition accent", optional: true },
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const axes = {
    rowAxis: requiredText(value.rowAxis, "rowAxis", { max: 24 }),
    columnAxis: requiredText(value.columnAxis, "columnAxis", { max: 24 }),
  };
  const named = (key) =>
    requireList(value[key], key, {
      min: 2,
      max: 2,
      noun: "axis categories",
    }).map((entry, index) => {
      requireKnownFields(
        entry,
        `${key}[${index}]`,
        properties[key].items.properties,
      );
      return {
        name: requiredText(entry.name, `${key}[${index}].name`, { max: 18 }),
      };
    });
  const rows = named("rows"),
    columns = named("columns");
  requireDistinctText(
    rows.map((row) => row.name),
    "row categories",
  );
  requireDistinctText(
    columns.map((column) => column.name),
    "column categories",
  );
  const entries = requireList(value.entries, "entries", {
    min: 2,
    max: 6,
    noun: "placements",
  }).map((entry, index) => {
    const field = `entries[${index}]`;
    requireKnownFields(entry, field, properties.entries.items.properties);
    return {
      row: requireIndex(entry.row, `${field}.row`, 2),
      column: requireIndex(entry.column, `${field}.column`, 2),
      label: requiredText(entry.label, `${field}.label`, { max: 28 }),
    };
  });
  for (let row = 0; row < 2; row++)
    for (let column = 0; column < 2; column++)
      if (
        entries.filter((entry) => entry.row === row && entry.column === column)
          .length > 2
      )
        throw new TypeError(
          "Each category intersection holds at most two placements",
        );
  return { ...presentationText(value), ...axes, rows, columns, entries };
}
export function render(parameters, { measureText, options }) {
  const layout = layoutDiagram(parameters, measureText, options);
  return {
    body: React.createElement(DiagramBody, { layout, options }),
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
