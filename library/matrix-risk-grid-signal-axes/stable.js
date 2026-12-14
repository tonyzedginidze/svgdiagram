import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredExactText,
  requiredText,
} from "svgdiagram-ai/kit";
import { RiskRubricBody, layoutRiskRubric } from "./matrix-risk-grid-signal-axes.jsx";

export const id = "matrix-risk-grid-signal-axes";

const LIMITS = Object.freeze({
  gridSize: 3,
  axisLabel: 24,
  axisLevelName: 18,
  ratings: { min: 2, max: 4 },
  ratingName: 18,
  description: 54,
});

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const axisSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: text(LIMITS.axisLabel),
    levelNames: {
      type: "array",
      minItems: LIMITS.gridSize,
      maxItems: LIMITS.gridSize,
      items: text(LIMITS.axisLevelName),
    },
  },
  required: ["label", "levelNames"],
};

const cellProperties = {
  row: text(LIMITS.axisLevelName),
  column: text(LIMITS.axisLevelName),
  level: text(LIMITS.ratingName),
  description: text(LIMITS.description),
};

export const systemInstruction =
  "Show a 3×3 risk or severity rubric matrix framed by directional top (xAxis) and left (yAxis) axis rails with ascending " +
  "three-bar level meters, nine semantic-tinted rating tiles carrying their response action, and a bottom severity key. " +
  `Give xAxis (usually impact or consequence) and yAxis (usually probability or likelihood), each with a label (1–${LIMITS.axisLabel} characters) ` +
  `and exactly 3 distinct levelNames (1–${LIMITS.axisLevelName} characters each) ordered from lowest to highest. ` +
  `Give levelNames: ${LIMITS.ratings.min}–${LIMITS.ratings.max} distinct categorical rating names (1–${LIMITS.ratingName} characters) ` +
  "ordered from least to most severe (such as Low, Medium, High, Critical). " +
  "Give cells: exactly 9 entries covering every yAxis × xAxis pair once, each with exact row, exact column, exact level from levelNames, " +
  `and a concise response or governance action description (1–${LIMITS.description} characters). ` +
  "Ratings are categorical and explicitly supplied per cell; never imply numeric scores or invent unrequested policies. " +
  presentationInstruction("that names the risk rubric or governance matrix");

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    xAxis: axisSchema,
    yAxis: axisSchema,
    levelNames: {
      type: "array",
      minItems: LIMITS.ratings.min,
      maxItems: LIMITS.ratings.max,
      items: text(LIMITS.ratingName),
    },
    cells: {
      type: "array",
      minItems: 9,
      maxItems: 9,
      items: {
        type: "object",
        additionalProperties: false,
        properties: cellProperties,
        required: ["row", "column", "level", "description"],
      },
    },
  },
  required: ["xAxis", "yAxis", "levelNames", "cells"],
};

function validAxis(axis, field) {
  requireObject(axis, field);
  requireKnownFields(axis, field, axisSchema.properties);
  const levelNames = requireList(axis.levelNames, `${field}.levelNames`, {
    min: LIMITS.gridSize,
    max: LIMITS.gridSize,
    noun: "levels",
  }).map((name, index) => requiredExactText(name, `${field}.levelNames[${index}]`, { max: LIMITS.axisLevelName }));
  requireDistinctText(levelNames, `${field}.levelNames`);
  return {
    label: requiredText(axis.label, `${field}.label`, { max: LIMITS.axisLabel }),
    levelNames,
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const xAxis = validAxis(value.xAxis, "xAxis");
  const yAxis = validAxis(value.yAxis, "yAxis");
  const levelNames = requireList(value.levelNames, "levelNames", {
    ...LIMITS.ratings,
    noun: "ratings",
  }).map((name, index) => requiredExactText(name, `levelNames[${index}]`, { max: LIMITS.ratingName }));
  requireDistinctText(levelNames, "levelNames");

  const seen = new Set();
  const cells = requireList(value.cells, "cells", { min: 9, max: 9, noun: "cells" }).map((cell, index) => {
    const field = `cells[${index}]`;
    requireObject(cell, field);
    requireKnownFields(cell, field, cellProperties);
    const row = requiredExactText(cell.row, `${field}.row`, { max: LIMITS.axisLevelName });
    const column = requiredExactText(cell.column, `${field}.column`, { max: LIMITS.axisLevelName });
    if (!yAxis.levelNames.includes(row)) {
      throw new TypeError(`${field}.row must match a yAxis level: ${yAxis.levelNames.join(", ")}`);
    }
    if (!xAxis.levelNames.includes(column)) {
      throw new TypeError(`${field}.column must match an xAxis level: ${xAxis.levelNames.join(", ")}`);
    }
    const key = JSON.stringify([row, column]);
    if (seen.has(key)) throw new TypeError(`${field} repeats cell ${row} / ${column}`);
    seen.add(key);
    const level = requiredExactText(cell.level, `${field}.level`, { max: LIMITS.ratingName });
    if (!levelNames.includes(level)) {
      throw new TypeError(`${field}.level must match a rating in levelNames: ${levelNames.join(", ")}`);
    }
    const description = requiredText(cell.description, `${field}.description`, { max: LIMITS.description });
    return { row, column, level, description };
  });

  return { ...presentationText(value), xAxis, yAxis, levelNames, cells };
}

export function render(parameters, { measureText }) {
  const layout = layoutRiskRubric(parameters, measureText);
  return {
    body: React.createElement(RiskRubricBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, validate, render };
