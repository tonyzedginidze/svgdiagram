import React from "react";
import {
  DESIGN_STYLE_OPTIONS, PERSON_STYLE_OPTIONS, requiredIcon, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone,
  requireDistinctText, requireKnownFields, requireList, requireObject, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { NineBoxBody, layoutNineBox } from "./matrix-nine-box-graded-cells-placed-entries.jsx";

export const id = "matrix-nine-box-graded-cells-placed-entries";

const LIMITS = Object.freeze({ axisLabel: 24, levelName: 16, cellName: 24, levelLabel: 24, grades: { min: 2, max: 4 }, gradeName: 20, entries: { min: 3, max: 18 }, entryName: 24, entryDescription: 28, perCell: 4 });

export const systemInstruction = `Show a nine-box grid: two axes of three ordered levels each, forming nine cells, with ${LIMITS.entries.min}–${LIMITS.entries.max} named entries placed in the cell of their two supplied levels. It suits talent reviews (performance against potential), business portfolios (industry attractiveness against competitive strength), account or supplier segmentation and product line reviews.
Give xAxis (horizontal, left to right) and yAxis (vertical, bottom to top), each with a label of at most ${LIMITS.axisLabel} characters and exactly three distinct levelNames of at most ${LIMITS.levelName} characters, lowest first (such as Low, Medium, High).
Optionally give cells, all nine or none: each with column, the exact xAxis level name, row, the exact yAxis level name, a name of at most ${LIMITS.cellName} characters (such as Future leader or Invest and grow), and an optional level. Give every column and row pair exactly once. Use cell names the request supplies or the standard names of the named framework it asks for.
When the request grades cells into ordered action or priority groups (such as Develop, Retain, Grow or Harvest, Selective, Invest), give levelLabel, a heading of at most ${LIMITS.levelLabel} characters naming what the grades decide (such as Talent action or Investment strategy), levelNames, ${LIMITS.grades.min}–${LIMITS.grades.max} distinct grade names of at most ${LIMITS.gradeName} characters from lowest to highest, and give every cell a level, the exact grade name it belongs to; otherwise leave levelLabel, levelNames and every level out. Cell shading shows only these supplied grades; never derive a grade from a cell's position.
Give entries in the request's order, each with a distinct name of at most ${LIMITS.entryName} characters, an optional description of at most ${LIMITS.entryDescription} characters (a role, segment or short qualifier) for every entry or for none, an optional icon for every entry or for none (give icons for businesses, products, accounts or suppliers: a Tabler icon that fits, such as tabler:building-store or tabler:package, or for a named product, company or technology its thesvg-color logo, taking the -light variant when it has one, such as thesvg-color:github-light; leave icons out for people, who show their initials), column, the exact xAxis level name, and row, the exact yAxis level name. At most ${LIMITS.perCell} entries share one cell. Place entries only where the request assesses them; never infer a level from a name, invent an assessment or move an entry to balance the grid. Cells without entries stay empty. When the request is a made-up example, say so briefly in the subtext. ${presentationInstruction("that names the assessment")}`;

const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const axisSchema = {
  type: "object", additionalProperties: false,
  properties: { label: text(LIMITS.axisLabel), levelNames: { type: "array", minItems: 3, maxItems: 3, items: text(LIMITS.levelName) } },
  required: ["label", "levelNames"],
};
const cellProperties = { column: text(LIMITS.levelName), row: text(LIMITS.levelName), name: text(LIMITS.cellName), level: text(LIMITS.gradeName) };
const entryProperties = { name: text(LIMITS.entryName), description: text(LIMITS.entryDescription), icon: text(64), column: text(LIMITS.levelName), row: text(LIMITS.levelName) };

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    xAxis: axisSchema,
    yAxis: axisSchema,
    levelLabel: text(LIMITS.levelLabel),
    levelNames: { type: "array", minItems: LIMITS.grades.min, maxItems: LIMITS.grades.max, items: text(LIMITS.gradeName) },
    cells: { type: "array", minItems: 9, maxItems: 9, items: { type: "object", additionalProperties: false, properties: cellProperties, required: ["column", "row", "name"] } },
    entries: { type: "array", minItems: LIMITS.entries.min, maxItems: LIMITS.entries.max, items: { type: "object", additionalProperties: false, properties: entryProperties, required: ["name", "column", "row"] } },
  },
  required: ["xAxis", "yAxis", "entries"],
};

// Cell fills carry the supplied grades, so card fill and material stay out of the controls; one marker color avoids
// implying categories among entries.
export const options = {
  ...Object.fromEntries(["cardShape", "borderWeight", "shadow", "typography", "spacing", "iconPaint"].map(name => [name, DESIGN_STYLE_OPTIONS[name]])),
  avatarShape: PERSON_STYLE_OPTIONS.avatarShape,
  accent: { type: "color", label: "Accent", optional: true },
};

function validAxis(value, field) {
  requireObject(value, field);
  requireKnownFields(value, field, axisSchema.properties);
  requireList(value.levelNames, `${field}.levelNames`, { min: 3, max: 3, noun: "level names" });
  const levelNames = value.levelNames.map((name, i) => requiredExactText(name, `${field}.levelNames[${i}]`, { max: LIMITS.levelName }));
  requireDistinctText(levelNames, `${field}.levelNames`);
  return { label: requiredText(value.label, `${field}.label`, { max: LIMITS.axisLabel }), levelNames };
}

function level(value, field, axis) {
  const name = requiredExactText(value, field, { max: LIMITS.levelName });
  if (!axis.levelNames.includes(name)) throw new TypeError(`${field} must exactly name one of ${axis.levelNames.join(", ")}`);
  return name;
}

function validGrades(value) {
  if (value.levelNames === undefined) {
    if (value.levelLabel !== undefined) throw new TypeError("levelLabel heads the grades: give it only with levelNames");
    return {};
  }
  requireList(value.levelNames, "levelNames", { ...LIMITS.grades, noun: "grades" });
  const levelNames = value.levelNames.map((name, i) => requiredExactText(name, `levelNames[${i}]`, { max: LIMITS.gradeName }));
  requireDistinctText(levelNames, "levelNames");
  return { levelLabel: requiredText(value.levelLabel, "levelLabel", { max: LIMITS.levelLabel }), levelNames };
}

function validCells(value, xAxis, yAxis, levelNames) {
  requireList(value, "cells", { min: 9, max: 9, noun: "cells" });
  const cells = value.map((cell, i) => {
    const field = `cells[${i}]`;
    requireObject(cell, field);
    requireKnownFields(cell, field, cellProperties);
    let grade;
    if (cell.level !== undefined) {
      grade = requiredExactText(cell.level, `${field}.level`, { max: LIMITS.gradeName });
      if (!levelNames?.includes(grade)) throw new TypeError(`${field}.level must exactly name one of the supplied levelNames`);
    }
    return { column: level(cell.column, `${field}.column`, xAxis), row: level(cell.row, `${field}.row`, yAxis), name: requiredText(cell.name, `${field}.name`, { max: LIMITS.cellName }), ...(grade !== undefined && { level: grade }) };
  });
  requireAllOrNone(cells, "level", "Give a level for every cell or for none");
  if (new Set(cells.map(cell => JSON.stringify([cell.column, cell.row]))).size !== 9) throw new TypeError("cells must name every column and row pair exactly once");
  requireDistinctText(cells.map(cell => cell.name), "cells[].name");
  return cells;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const xAxis = validAxis(value.xAxis, "xAxis"), yAxis = validAxis(value.yAxis, "yAxis");
  const grades = validGrades(value);
  const cells = value.cells === undefined ? undefined : validCells(value.cells, xAxis, yAxis, grades.levelNames);
  if (grades.levelNames && cells?.[0].level === undefined) throw new TypeError("levelNames need cells with a level on every cell");
  requireList(value.entries, "entries", { min: LIMITS.entries.min, max: LIMITS.entries.max, noun: "entries" });
  const entries = value.entries.map((entry, i) => {
    const field = `entries[${i}]`;
    requireObject(entry, field);
    requireKnownFields(entry, field, entryProperties);
    const description = optionalText(entry.description, `${field}.description`, { max: LIMITS.entryDescription });
    const icon = entry.icon === undefined ? undefined : requiredIcon(entry.icon, `${field}.icon`);
    return { name: requiredText(entry.name, `${field}.name`, { max: LIMITS.entryName }), ...(description !== undefined && { description }), ...(icon !== undefined && { icon }), column: level(entry.column, `${field}.column`, xAxis), row: level(entry.row, `${field}.row`, yAxis) };
  });
  requireAllOrNone(entries, "description", "Give a description for every entry or for none");
  requireAllOrNone(entries, "icon", "Give an icon for every entry or for none");
  requireDistinctText(entries.map(entry => entry.name), "entries[].name");
  const occupancy = new Map();
  entries.forEach(entry => {
    const key = JSON.stringify([entry.column, entry.row]), count = (occupancy.get(key) ?? 0) + 1;
    if (count > LIMITS.perCell) throw new TypeError(`At most ${LIMITS.perCell} entries can share the ${entry.column} / ${entry.row} cell`);
    occupancy.set(key, count);
  });
  return { ...presentationText(value), xAxis, yAxis, ...grades, ...(cells && { cells }), entries };
}

export function render({ title, subtext, ...parameters }, { measureText, options }) {
  const layout = layoutNineBox(parameters, measureText, options);
  return { body: React.createElement(NineBoxBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
