import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireAllOrNone,
  requireDistinctText,
  requireIndex,
  requireKnownFields,
  requireList,
  requireObject,
  requiredExactText,
} from "svgdiagram-ai/kit";
import { TileMapBody, layoutTileMap } from "./chart-tile-grid-map-positioned-codes-shaded-values.jsx";

export const id = "chart-tile-grid-map-positioned-codes-shaded-values";

const LIMITS = Object.freeze({ cells: { min: 6, max: 60 }, rows: 12, columns: 16, name: 24, prefix: 3, suffix: 12 });
const DISPLAY_KEY = /^[A-Z][A-Z0-9]{0,2}(?![\s\S])/;

export const systemInstruction = `Show one measure across places as a tile grid map: every place is an equal square tile set at a supplied grid position, so the arrangement reads as a rough map, such as customers per million by US state, sales by European country, or incidents by office floor and zone.
Give six to sixty cells. Each cell has an id that is the place's visible short code, 1 to 3 capital letters or digits starting with a letter (such as CA, DE or F3), a zero-based row from 0 to ${LIMITS.rows - 1} (0 is the top) and a zero-based column from 0 to ${LIMITS.columns - 1} (0 is the left), and one finite numeric value. Arrange rows and columns to approximate where the places sit relative to each other, keeping neighbors adjacent; use a widely used tile layout when one exists, such as the common US state tile grid. Ids and positions must all differ. Leave out the value of a place that has no data, so never add a value to fill it; give at least one value. All values are one quantity in one unit; the lowest value is drawn palest and the highest strongest, so shade shows size only, never good or bad. Optional name of 1 to ${LIMITS.name} characters is the place's full name, given for every cell or for none; give names only when the codes are not widely known. Optional prefix of 1 to ${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1 to ${LIMITS.suffix} characters is the supplied common unit or magnitude, such as %, k, or per M. Keep the supplied values exactly; never invent, round, or estimate numbers.
${presentationInstruction("that names the measure")}`;

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: text(LIMITS.prefix),
    suffix: text(LIMITS.suffix),
    cells: {
      type: "array",
      minItems: LIMITS.cells.min,
      maxItems: LIMITS.cells.max,
      items: {
        type: "object",
  additionalProperties: false,
        properties: {
          id: { ...text(3), pattern: "^[A-Z][A-Z0-9]{0,2}(?![\\s\\S])" },
          name: text(LIMITS.name),
          row: { type: "integer", minimum: 0, maximum: LIMITS.rows - 1 },
          column: { type: "integer", minimum: 0, maximum: LIMITS.columns - 1 },
          value: { type: "number" },
        },
        required: ["id", "row", "column"],
      },
    },
  },
  required: ["cells"],
};

export const options = {
  ...Object.fromEntries(["cardShape", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validCell(cell, position) {
  const field = `cells[${position}]`;
  requireObject(cell, field);
  requireKnownFields(cell, field, responseSchema.properties.cells.items.properties);
  const id = requiredExactText(cell.id, `${field}.id`, { max: 3 });
  if (!DISPLAY_KEY.test(id)) throw new TypeError(`${field}.id must be 1–3 capital letters or digits starting with a letter`);
  if (cell.value !== undefined && !Number.isFinite(cell.value)) throw new TypeError(`${field}.value must be a finite number, or left out when the place has no data`);
  const name = optionalText(cell.name, `${field}.name`, { max: LIMITS.name });
  return {
    id,
    ...(name !== undefined && { name }),
    row: requireIndex(cell.row, `${field}.row`, LIMITS.rows),
    column: requireIndex(cell.column, `${field}.column`, LIMITS.columns),
    ...(cell.value !== undefined && { value: cell.value }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix }), suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  requireList(value.cells, "cells", { ...LIMITS.cells, noun: "cells" });
  const cells = value.cells.map(validCell);
  const ids = new Set(), places = new Set();
  for (const cell of cells) {
    if (ids.has(cell.id)) throw new TypeError(`cells must have different ids; ${cell.id} repeats`);
    ids.add(cell.id);
    const place = `${cell.row}:${cell.column}`;
    if (places.has(place)) throw new TypeError(`cells must sit at different positions; row ${cell.row}, column ${cell.column} has more than one`);
    places.add(place);
  }
  requireAllOrNone(cells, "name", "name must be given for every cell or for none");
  if (cells[0].name !== undefined) requireDistinctText(cells.map((cell) => cell.name), "cell names");
  if (!cells.some((cell) => cell.value !== undefined)) throw new TypeError("at least one cell must have a value");
  return { ...presentationText(value), ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), cells };
}

export function render({ title, subtext, ...map }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTileMap(map, measureText, options, localize);
  return { body: React.createElement(TileMapBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
