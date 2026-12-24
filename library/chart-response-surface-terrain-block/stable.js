import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  NUMERIC_AXIS_SCHEMA,
  STABLE_RESPONSE_PROPERTIES,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireIndex,
  requireKnownFields,
  requireList,
  requireObject,
  requiredNumber,
  requiredText,
  validNumericAxis,
} from "svgdiagram-ai/kit";
import { ResponseSurfaceBody, layoutResponseSurface } from "./chart-response-surface-terrain-block.jsx";

export const id = "chart-response-surface-terrain-block";
const LIMITS = Object.freeze({ columns: { min: 5, max: 8 }, rows: { min: 5, max: 8 }, valueLabel: 28, unit: 12 });

export const systemInstruction = `Show how one measured outcome responds to two numeric inputs as a 3D response surface: a grid of values over every combination of the inputs' sample values, drawn as a lit mesh on a projected terrain block whose height at each grid point is exactly the value there, shaded in bands of the value scale, with the highest point marked by its value and the two input values that give it. Suits profit by price and discount, process yield by temperature and pressure, conversion by price and trial length, campaign return by budget and frequency, or energy use by speed and load.
Describe the input along the columns in xAxis and the input along the rows in yAxis, each with a label of 1 to 24 characters and an optional unit of 1 to 12 characters. Give columns, five to eight strictly increasing numbers that are the column input's sample values, and rows, five to eight strictly increasing numbers that are the row input's sample values; positions along each floor axis are exactly proportional to these numbers. Name the outcome in valueLabel, 1 to ${LIMITS.valueLabel} characters, with its optional unit. Give exactly one cell for every row and column crossing, each with a zero-based row and column (the first row is 0 and the first column is 0) and one finite value. The highest value must occur at exactly one crossing. Keep the supplied sample values and cell values exactly; never interpolate, smooth, round, invent or estimate numbers.
${presentationInstruction("that names the outcome and the two inputs")}`;

const samples = (limits) => ({ type: "array", minItems: limits.min, maxItems: limits.max, items: { type: "number" } });
const cellProperties = {
  row: { type: "integer", minimum: 0, maximum: LIMITS.rows.max - 1 },
  column: { type: "integer", minimum: 0, maximum: LIMITS.columns.max - 1 },
  value: { type: "number" },
};
const axisSchema = { ...NUMERIC_AXIS_SCHEMA, additionalProperties: false };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    xAxis: axisSchema,
    yAxis: axisSchema,
    columns: samples(LIMITS.columns),
    rows: samples(LIMITS.rows),
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    cells: {
      type: "array",
      minItems: LIMITS.rows.min * LIMITS.columns.min,
      maxItems: LIMITS.rows.max * LIMITS.columns.max,
      items: { type: "object", additionalProperties: false, properties: cellProperties, required: Object.keys(cellProperties) },
    },
  },
  required: ["xAxis", "yAxis", "columns", "rows", "valueLabel", "cells"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validSamples(value, field, limits) {
  const numbers = requireList(value, field, { ...limits, noun: `${field} sample values` }).map((number, position) => requiredNumber(number, `${field}[${position}]`));
  numbers.forEach((number, position) => {
    if (position && !(number > numbers[position - 1])) throw new TypeError(`${field} must be strictly increasing; ${field}[${position}] is not above ${field}[${position - 1}]`);
  });
  return numbers;
}

function validAxis(value, field) {
  requireObject(value, field);
  requireKnownFields(value, field, NUMERIC_AXIS_SCHEMA.properties);
  return validNumericAxis(value, field);
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const xAxis = validAxis(value.xAxis, "xAxis"), yAxis = validAxis(value.yAxis, "yAxis");
  const columns = validSamples(value.columns, "columns", LIMITS.columns), rows = validSamples(value.rows, "rows", LIMITS.rows);
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel });
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  const crossings = rows.length * columns.length;
  const places = new Set();
  const cells = requireList(value.cells, "cells", { min: crossings, max: crossings, noun: "cells (exactly one per row and column crossing)" }).map((cell, position) => {
    const field = `cells[${position}]`;
    requireObject(cell, field);
    requireKnownFields(cell, field, cellProperties);
    const valid = { row: requireIndex(cell.row, `${field}.row`, rows.length), column: requireIndex(cell.column, `${field}.column`, columns.length), value: requiredNumber(cell.value, `${field}.value`) };
    const place = `${valid.row}:${valid.column}`;
    if (places.has(place)) throw new TypeError(`cells must sit at different crossings; row ${valid.row}, column ${valid.column} has more than one`);
    places.add(place);
    return valid;
  });
  const highest = Math.max(...cells.map((cell) => cell.value));
  if (cells.filter((cell) => cell.value === highest).length > 1) throw new TypeError(`The highest value, ${highest}, must occur at exactly one crossing so its peak can be marked`);
  return { ...presentationText(value), xAxis, yAxis, columns, rows, valueLabel, ...(unit !== undefined && { unit }), cells };
}

export function render({ title, subtext, ...surface }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutResponseSurface(surface, measureText, options, localize);
  return { body: React.createElement(ResponseSurfaceBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
