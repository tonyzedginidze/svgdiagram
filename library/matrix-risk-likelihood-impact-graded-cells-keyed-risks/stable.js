import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctIdentifiers, requireDistinctText, requireKnownFields,
  requireList, requireObject, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { RiskMatrixBody, layoutRiskMatrix } from "./matrix-risk-likelihood-impact-graded-cells-keyed-risks.jsx";

export const id = "matrix-risk-likelihood-impact-graded-cells-keyed-risks";

const LIMITS = Object.freeze({
  axisLabel: 32, axisLevels: { min: 3, max: 5 }, axisLevelName: 20,
  ratings: { min: 2, max: 4 }, ratingName: 24,
  entries: { min: 3, max: 15 }, entryId: 3, entryLabel: 40, keyLabel: 16, markersPerCell: 6,
});
const ENTRY_ID = /^[A-Z][A-Z0-9]{0,2}$/;

export const systemInstruction = `Show a graded likelihood-by-impact grid: ${LIMITS.axisLevels.min}–${LIMITS.axisLevels.max} ordered levels on each axis, every cell carrying its supplied rating, and ${LIMITS.entries.min}–${LIMITS.entries.max} keyed entries placed in their cells, with an optional move to the cell expected after treatment and a register listing each entry's rating. It suits project, programme, operational, security, compliance, supplier or safety risk assessments.
Give yAxis, the vertical axis (usually likelihood), and xAxis, the horizontal axis (usually impact or consequence), each with a label of at most ${LIMITS.axisLabel} characters and levelNames: ${LIMITS.axisLevels.min}–${LIMITS.axisLevels.max} distinct level names of at most ${LIMITS.axisLevelName} characters, from lowest to highest.
Give levelNames, ${LIMITS.ratings.min}–${LIMITS.ratings.max} distinct rating names of at most ${LIMITS.ratingName} characters, from least to most severe (such as Low, Medium, High, Critical). Their colors run from green through amber to red in that order, so give the order the request's rating scheme uses.
Give cells: exactly one cell for every pair of a yAxis level and an xAxis level, each with row, the exact yAxis level name, column, the exact xAxis level name, and level, the exact rating name of that cell. Use the request's rating scheme; when it names none, rate cells so severity rises with both axes and say in the subtext that the ratings are illustrative. Never leave a cell out.
For each entry give id, a display key of one to three characters, a capital letter followed by capitals or digits (R1, R12), label, the entry in at most ${LIMITS.entryLabel} characters, row and column, the exact level names of its assessed cell, and residual only when the request gives an expected position after treatment: an object with its own row and column. At most ${LIMITS.markersPerCell} markers (entries and residual positions together) share one cell. When any entry has a residual, give currentLabel and targetLabel, the key's names for the assessed and after-treatment markers in the request's language, each at most ${LIMITS.keyLabel} characters (such as Current and After treatment). Never invent risks, ratings or positions the request does not supply. When the request is a made-up example, say so briefly in the subtext; never label the request's own assessment as fictional. ${presentationInstruction("that names the assessment")}`;

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const axisSchema = {
  type: "object", additionalProperties: false,
  properties: {
    label: text(LIMITS.axisLabel),
    levelNames: { type: "array", minItems: LIMITS.axisLevels.min, maxItems: LIMITS.axisLevels.max, items: text(LIMITS.axisLevelName) },
  },
  required: ["label", "levelNames"],
};
const positionProperties = { row: text(LIMITS.axisLevelName), column: text(LIMITS.axisLevelName) };
const cellProperties = { ...positionProperties, level: text(LIMITS.ratingName) };
const entryProperties = {
  id: { type: "string", minLength: 1, maxLength: LIMITS.entryId, pattern: ENTRY_ID.source },
  label: text(LIMITS.entryLabel),
  ...positionProperties,
  residual: { type: "object", additionalProperties: false, properties: positionProperties, required: ["row", "column"] },
};

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    yAxis: axisSchema,
    xAxis: axisSchema,
    levelNames: { type: "array", minItems: LIMITS.ratings.min, maxItems: LIMITS.ratings.max, items: text(LIMITS.ratingName) },
    cells: {
      type: "array", minItems: LIMITS.axisLevels.min ** 2, maxItems: LIMITS.axisLevels.max ** 2,
      items: { type: "object", additionalProperties: false, properties: cellProperties, required: ["row", "column", "level"] },
    },
    entries: {
      type: "array", minItems: LIMITS.entries.min, maxItems: LIMITS.entries.max,
      items: { type: "object", additionalProperties: false, properties: entryProperties, required: ["id", "label", "row", "column"] },
    },
    currentLabel: text(LIMITS.keyLabel),
    targetLabel: text(LIMITS.keyLabel),
  },
  required: ["yAxis", "xAxis", "levelNames", "cells", "entries"],
};

export const options = {
  ...Object.fromEntries(["cardShape", "typography", "spacing"].map((name) => [name, DESIGN_STYLE_OPTIONS[name]])),
};

function validAxis(axis, field) {
  requireObject(axis, field);
  requireKnownFields(axis, field, axisSchema.properties);
  requireList(axis.levelNames, `${field}.levelNames`, { ...LIMITS.axisLevels, noun: "levels" });
  const levelNames = axis.levelNames.map((name, index) => requiredExactText(name, `${field}.levelNames[${index}]`, { max: LIMITS.axisLevelName }));
  requireDistinctText(levelNames, `${field}.levelNames`);
  return { label: requiredText(axis.label, `${field}.label`, { max: LIMITS.axisLabel }), levelNames };
}

function reference(value, field, names, owner) {
  const name = requiredExactText(value, field, { max: LIMITS.axisLevelName });
  if (!names.includes(name)) throw new TypeError(`${field} must be the exact name of one of the ${owner}: ${names.join(", ")}`);
  return name;
}

function validPosition(position, field, yAxis, xAxis) {
  return {
    row: reference(position.row, `${field}.row`, yAxis.levelNames, "yAxis levels"),
    column: reference(position.column, `${field}.column`, xAxis.levelNames, "xAxis levels"),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const yAxis = validAxis(value.yAxis, "yAxis"), xAxis = validAxis(value.xAxis, "xAxis");
  requireList(value.levelNames, "levelNames", { ...LIMITS.ratings, noun: "ratings" });
  const levelNames = value.levelNames.map((name, index) => requiredExactText(name, `levelNames[${index}]`, { max: LIMITS.ratingName }));
  requireDistinctText(levelNames, "levelNames");
  const cellCount = yAxis.levelNames.length * xAxis.levelNames.length;
  requireList(value.cells, "cells", { min: cellCount, max: cellCount, noun: "cells, one for every row and column pair" });
  const seen = new Set();
  const cells = value.cells.map((cell, index) => {
    const field = `cells[${index}]`;
    requireObject(cell, field);
    requireKnownFields(cell, field, cellProperties);
    const position = validPosition(cell, field, yAxis, xAxis), key = JSON.stringify([position.row, position.column]);
    if (seen.has(key)) throw new TypeError(`${field} repeats the cell ${position.row} / ${position.column}; give every row and column pair once`);
    seen.add(key);
    const level = requiredExactText(cell.level, `${field}.level`, { max: LIMITS.ratingName });
    if (!levelNames.includes(level)) throw new TypeError(`${field}.level must be the exact name of one of the ratings: ${levelNames.join(", ")}`);
    return { ...position, level };
  });
  requireList(value.entries, "entries", { ...LIMITS.entries, noun: "entries" });
  const occupancy = new Map();
  const occupy = (position, field) => {
    const key = JSON.stringify([position.row, position.column]), count = (occupancy.get(key) ?? 0) + 1;
    if (count > LIMITS.markersPerCell) throw new TypeError(`${field} puts more than ${LIMITS.markersPerCell} markers in the cell ${position.row} / ${position.column}`);
    occupancy.set(key, count);
  };
  const entries = value.entries.map((entry, index) => {
    const field = `entries[${index}]`;
    requireObject(entry, field);
    requireKnownFields(entry, field, entryProperties);
    const entryId = requiredExactText(entry.id, `${field}.id`, { max: LIMITS.entryId });
    if (!ENTRY_ID.test(entryId)) throw new TypeError(`${field}.id must be one to three characters: a capital letter followed by capitals or digits, such as R1`);
    const position = validPosition(entry, field, yAxis, xAxis);
    occupy(position, field);
    let residual;
    if (entry.residual !== undefined) {
      requireObject(entry.residual, `${field}.residual`);
      requireKnownFields(entry.residual, `${field}.residual`, positionProperties);
      residual = validPosition(entry.residual, `${field}.residual`, yAxis, xAxis);
      if (residual.row === position.row && residual.column === position.column) throw new TypeError(`${field}.residual repeats the entry's own cell; leave residual out when the position does not change`);
      occupy(residual, `${field}.residual`);
    }
    return { id: entryId, label: requiredText(entry.label, `${field}.label`, { max: LIMITS.entryLabel }), ...position, ...(residual && { residual }) };
  });
  requireDistinctIdentifiers(entries.map((entry) => entry.id), "entries[].id");
  const moved = entries.some((entry) => entry.residual);
  const keyLabels = Object.fromEntries(["currentLabel", "targetLabel"].map((name) => {
    if (!moved) {
      if (value[name] !== undefined) throw new TypeError(`${name} names the residual key; give it only when an entry has a residual`);
      return [name, undefined];
    }
    return [name, requiredText(value[name], name, { max: LIMITS.keyLabel })];
  }));
  if (moved) requireDistinctText([keyLabels.currentLabel, keyLabels.targetLabel], "currentLabel and targetLabel");
  return {
    ...presentationText(value), yAxis, xAxis, levelNames, cells, entries,
    ...(moved && keyLabels),
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options }) {
  const layout = layoutRiskMatrix(parameters, measureText, options);
  return {
    body: React.createElement(RiskMatrixBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
