import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireAllOrNone,
  requireDistinctText,
  requireIndex,
  requireKnownFields,
  requireList,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import {
  GRID,
  HoneycombBody,
  layoutHoneycomb,
  touching,
} from "./framework-hexagonal-prism-cluster-adjacent-capabilities.jsx";

export const id = "framework-hexagonal-prism-cluster-adjacent-capabilities";

const LABEL_MAX = 20;
const CELL_COUNT = Object.freeze({ min: 4, max: 9 });

export const systemInstruction =
  `Show one central hub and ${CELL_COUNT.min}–${CELL_COUNT.max} surrounding cells as touching hexagonal tiles of one honeycomb, ` +
  "where tiles that touch are closely related or work together: capabilities around a core offer, skills around a team's " +
  "purpose, or services around a platform. The hub has a label up to 20 characters and stands at row 2, column 4. Each cell " +
  "has a row from 0 (back) to 4 (front), a column from 0 (left) to 8, and a label up to 20 characters. The grid uses doubled " +
  "columns: row + column is always even, tiles in one row sit two columns apart, and a tile touches the tiles two columns " +
  "away in its own row and one column away in the rows directly above and below. Every position holds one tile at most, " +
  "and every cell must connect to the hub through touching tiles. Place closely related cells next to each other and " +
  "next to the hub. Optionally give the hub and every cell an icon, a fitting Tabler icon such as tabler:target, or none " +
  "of them. Touching and position show relatedness only, not order, size or importance. " +
  presentationInstruction("that names the capability set");

const labelSchema = { type: "string", minLength: 1, maxLength: LABEL_MAX };
const iconSchema = { type: "string", minLength: 1, maxLength: 64 };
const hubProperties = { label: labelSchema, icon: iconSchema };
const cellProperties = {
  row: { type: "integer", minimum: 0, maximum: GRID.rows - 1 },
  column: { type: "integer", minimum: 0, maximum: GRID.columns - 1 },
  label: labelSchema,
  icon: iconSchema,
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: { type: "object", additionalProperties: false, properties: hubProperties, required: ["label"] },
    cells: {
      type: "array",
      minItems: CELL_COUNT.min,
      maxItems: CELL_COUNT.max,
      items: { type: "object", additionalProperties: false, properties: cellProperties, required: ["row", "column", "label"] },
    },
  },
  required: ["hub", "cells"],
};

function validIcon(icon, field) {
  return icon === undefined ? {} : { icon: requiredIcon(icon, field) };
}

function validCell(cell, index) {
  const field = `cells[${index}]`;
  requireKnownFields(cell, field, cellProperties);
  const row = requireIndex(cell.row, `${field}.row`, GRID.rows);
  const column = requireIndex(cell.column, `${field}.column`, GRID.columns);
  if ((row + column) % 2) throw new TypeError(`${field} is at row ${row}, column ${column}; row + column must be even on the doubled-column grid`);
  if (row === GRID.hub.row && column === GRID.hub.column) throw new TypeError(`${field} is at row ${row}, column ${column}, which the hub holds`);
  return { row, column, label: requiredText(cell.label, `${field}.label`, { max: LABEL_MAX }), ...validIcon(cell.icon, `${field}.icon`) };
}

function requireConnectedCluster(cells) {
  const reached = [GRID.hub];
  for (let next = 0; next < reached.length; next++) {
    cells.filter((cell) => !reached.includes(cell) && touching(cell, reached[next])).forEach((cell) => reached.push(cell));
  }
  const detached = cells.filter((cell) => !reached.includes(cell));
  if (detached.length) {
    throw new TypeError(`Every cell must connect to the hub through touching tiles; ${detached.map((cell) => `"${cell.label}"`).join(", ")} ${detached.length === 1 ? "does" : "do"} not`);
  }
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireKnownFields(value.hub, "hub", hubProperties);
  const hub = { label: requiredText(value.hub.label, "hub.label", { max: LABEL_MAX }), ...validIcon(value.hub.icon, "hub.icon") };
  const cells = requireList(value.cells, "cells", { ...CELL_COUNT, noun: "cells" }).map(validCell);
  const positions = new Map();
  cells.forEach((cell) => {
    const key = `${cell.row},${cell.column}`;
    if (positions.has(key)) throw new TypeError(`"${positions.get(key)}" and "${cell.label}" both sit at row ${cell.row}, column ${cell.column}; each position holds one tile`);
    positions.set(key, cell.label);
  });
  requireConnectedCluster(cells);
  requireAllOrNone([hub, ...cells], "icon", "Give the hub and every cell an icon, or none of them");
  requireDistinctText([hub.label, ...cells.map((cell) => cell.label)], "Hub and cell labels");
  return { ...presentationText(value), hub, cells };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutHoneycomb(parameters, measureText);
  return {
    body: React.createElement(HoneycombBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, validate, render };
