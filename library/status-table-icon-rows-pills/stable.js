import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, STATUS_TONE_IDS, optionalText, presentationInstruction, presentationText, requireChoice, requireList,
  requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { COLUMN_KINDS, progressShare } from "./values.js";
import { StatusTableBody, layoutStatusTable } from "./status-table-icon-rows-pills.jsx";

export const id = "status-table-icon-rows-pills";

export const systemInstruction = `Show a status table: two to eight items of the same kind, one per row, each with the same few facts and optionally a status, such as projects with an owner, due date, and status, services with uptime and latency, or leads with a source and priority.
Name the item column in itemLabel using up to 20 characters (such as Project or Service). Give zero to three value columns, each with a label of up to 16 characters and a kind: text for words, number for counts, amounts, and figures, or progress for completion given as a percentage from 0% to 100% (such as 80%). For each row give a title of up to 32 characters, an optional description of up to 40 characters (such as a team or a category), one icon id, and one value of up to 24 characters per column in column order, or an empty values array when columns is empty. Add statusLabel of up to 16 characters (such as Status or Priority), and a status and tone for every row, only when the items have a state; each status is up to 16 characters and each tone is positive (on track, healthy, done), warning (at risk, degraded, medium), negative (blocked, down, high risk), or neutral (paused, not started, low).
Use the facts the request gives; never invent numbers, dates, or people, and leave a column out when the request gives nothing for it. ${presentationInstruction("that names the table")}
Icons: use a Tabler icon that fits the item (such as tabler:folder, tabler:server, tabler:user, tabler:shopping-cart, tabler:mail). When an item is a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:stripe, thesvg-color:github-light, thesvg-color:postgresql).`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    itemLabel: { type: "string", maxLength: 20 },
    columns: {
      type: "array",
      maxItems: 3,
      items: {
        type: "object",
        properties: { label: { type: "string", maxLength: 16 }, kind: { type: "string", enum: COLUMN_KINDS } },
        required: ["label", "kind"],
      },
    },
    statusLabel: { type: "string", maxLength: 16 },
    rows: {
      type: "array",
      minItems: 2,
      maxItems: 8,
      items: {
        type: "object",
        properties: {
          title: { type: "string", maxLength: 32 },
          description: { type: "string", maxLength: 40 },
          icon: { type: "string", maxLength: 64 },
          values: { type: "array", maxItems: 3, items: { type: "string", maxLength: 24 } },
          status: { type: "string", maxLength: 16 },
          tone: { type: "string", enum: STATUS_TONE_IDS },
        },
        required: ["title", "icon", "values"],
      },
    },
  },
  required: ["itemLabel", "columns", "rows"],
};

// The accent colors the icon tiles; status pills keep their fixed tones.
export const options = {
  ...DESIGN_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validColumns(columns) {
  requireList(columns, "columns", { max: 3, noun: "value columns" });
  return columns.map((column, index) => {
    const field = `columns[${index}]`;
    requireChoice(requireObject(column, field).kind, `${field}.kind`, COLUMN_KINDS);
    return { label: requiredText(column.label, `${field}.label`, { max: 16 }), kind: column.kind };
  });
}

function validStatus(row, field) {
  return { status: requiredText(row.status, `${field}.status`, { max: 16 }), tone: requireChoice(row.tone, `${field}.tone`, STATUS_TONE_IDS) };
}

function validValue(value, field, kind) {
  const text = requiredText(value, field, { max: 24 });
  if (kind === "progress" && progressShare(text) === null) throw new TypeError(`${field} must be a percentage from 0% to 100%, such as 80%`);
  return text;
}

function validRow(row, index, columns, hasStatus) {
  const field = `rows[${index}]`;
  requireObject(row, field);
  const values = row.values;
  requireList(values, `${field}.values`, { min: columns.length, max: columns.length, noun: "values, one per column" });
  if (hasStatus !== (row.status !== undefined) || hasStatus !== (row.tone !== undefined)) throw new TypeError(`${field}.status and ${field}.tone must be given exactly when statusLabel is`);
  const description = optionalText(row.description, `${field}.description`, { max: 40 });
  return {
    title: requiredText(row.title, `${field}.title`, { max: 32 }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(row.icon, `${field}.icon`),
    values: values.map((value, valueIndex) => validValue(value, `${field}.values[${valueIndex}]`, columns[valueIndex].kind)),
    ...(hasStatus && validStatus(row, field)),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.rows, "rows", { min: 2, max: 8, noun: "items" });
  const itemLabel = requiredText(value.itemLabel, "itemLabel", { max: 20 });
  const columns = validColumns(value.columns);
  const statusLabel = optionalText(value.statusLabel, "statusLabel", { max: 16 });
  const rows = value.rows.map((row, index) => validRow(row, index, columns, statusLabel !== undefined));
  return {
    ...presentationText(value), itemLabel, columns, ...(statusLabel !== undefined && { statusLabel }), rows,
  };
}

export function render({ title, subtext, itemLabel, columns, statusLabel, rows }, { measureText, options }) {
  const layout = layoutStatusTable({ itemLabel, columns, statusLabel, rows }, measureText, options);
  return {
    body: React.createElement(StatusTableBody, { rows, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
