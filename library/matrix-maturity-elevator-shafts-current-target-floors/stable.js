import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireList, requireObject, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { ElevatorBody, layoutElevators } from "./matrix-maturity-elevator-shafts-current-target-floors.jsx";

export const id = "matrix-maturity-elevator-shafts-current-target-floors";

const LIMITS = Object.freeze({ levels: [3, 5], levelName: 16, rows: [3, 6], rowName: 24, keyLabel: 16 });

export const systemInstruction = `Show a maturity assessment as the cutaway of a building: ${LIMITS.levels[0]}–${LIMITS.levels[1]} ordered levels are its floors, lowest at the ground, and ${LIMITS.rows[0]}–${LIMITS.rows[1]} assessed rows each own an elevator whose car stands at the row's current level, with an optional dashed outline at its target floor. It suits digital, data, security, process or skills maturity, readiness reviews and tier progress. Give levels in ascending order, each with a distinct name of 1–${LIMITS.levelName} characters. For each row give a distinct name of 1–${LIMITS.rowName} characters, currentLevel, the exact name of its assessed level, and an optional targetLevel, the exact name of the level it aims for, at or above currentLevel. Use only assessments and targets the request supplies; never invent levels or targets, and leave targetLevel out when the request gives none. Give currentLabel, and give targetLabel exactly when at least one row has a targetLevel: the key's names for assessed and aimed-for levels in the request's language, each 1–${LIMITS.keyLabel} characters, such as Current and Target. ${presentationInstruction("that names the assessment")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    levels: {
      type: "array", minItems: LIMITS.levels[0], maxItems: LIMITS.levels[1],
      items: { type: "object", properties: { name: { type: "string", minLength: 1, maxLength: LIMITS.levelName } }, required: ["name"] },
    },
    rows: {
      type: "array", minItems: LIMITS.rows[0], maxItems: LIMITS.rows[1],
      items: {
        type: "object",
        properties: {
          name: { type: "string", minLength: 1, maxLength: LIMITS.rowName },
          currentLevel: { type: "string", minLength: 1, maxLength: LIMITS.levelName },
          targetLevel: { type: "string", minLength: 1, maxLength: LIMITS.levelName },
        },
        required: ["name", "currentLevel"],
      },
    },
    currentLabel: { type: "string", minLength: 1, maxLength: LIMITS.keyLabel },
    targetLabel: { type: "string", minLength: 1, maxLength: LIMITS.keyLabel },
  },
  required: ["levels", "rows", "currentLabel"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

function levelReference(value, field, names) {
  const name = requiredExactText(value, field, { max: LIMITS.levelName });
  if (!names.includes(name)) throw new TypeError(`${field} must be the exact name of one of the levels: ${names.join(", ")}`);
  return name;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.levels, "levels", { min: LIMITS.levels[0], max: LIMITS.levels[1], noun: "levels" });
  const levels = value.levels.map((level, index) => {
    requireObject(level, `levels[${index}]`);
    return { name: requiredExactText(level.name, `levels[${index}].name`, { max: LIMITS.levelName }) };
  });
  const names = levels.map((level) => level.name);
  requireDistinctText(names, "Level names");
  requireList(value.rows, "rows", { min: LIMITS.rows[0], max: LIMITS.rows[1], noun: "rows" });
  const rows = value.rows.map((row, index) => {
    const field = `rows[${index}]`;
    requireObject(row, field);
    const currentLevel = levelReference(row.currentLevel, `${field}.currentLevel`, names);
    const targetLevel = row.targetLevel === undefined ? undefined : levelReference(row.targetLevel, `${field}.targetLevel`, names);
    if (targetLevel !== undefined && names.indexOf(targetLevel) < names.indexOf(currentLevel)) throw new TypeError(`${field}.targetLevel must be at or above currentLevel`);
    return { name: requiredText(row.name, `${field}.name`, { max: LIMITS.rowName }), currentLevel, ...(targetLevel !== undefined && { targetLevel }) };
  });
  requireDistinctText(rows.map((row) => row.name), "Row names");
  const currentLabel = requiredText(value.currentLabel, "currentLabel", { max: LIMITS.keyLabel });
  const targetLabel = optionalText(value.targetLabel, "targetLabel", { max: LIMITS.keyLabel });
  const targeted = rows.some((row) => row.targetLevel !== undefined);
  if (targeted !== (targetLabel !== undefined)) throw new TypeError("Give targetLabel exactly when at least one row has a targetLevel");
  if (targetLabel !== undefined) requireDistinctText([currentLabel, targetLabel], "currentLabel and targetLabel");
  return { ...presentationText(value), levels, rows, currentLabel, ...(targetLabel !== undefined && { targetLabel }) };
}

export function render({ title, subtext, ...parameters }, { measureText, options }) {
  const layout = layoutElevators(parameters, measureText);
  return {
    body: React.createElement(ElevatorBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
