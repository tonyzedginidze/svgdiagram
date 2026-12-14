import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone,
  requireDistinctText, requireKnownFields, requireList, requireObject, requiredExactText, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { MaturityGridBody, layoutMaturityGrid } from "./matrix-maturity-levels-capability-rows-current-target.jsx";

export const id = "matrix-maturity-levels-capability-rows-current-target";

const LIMITS = Object.freeze({
  levels: { min: 4, max: 5 }, levelName: 16, levelDescription: 40,
  rows: { min: 3, max: 7 }, rowName: 28, keyLabel: 16,
});

export const systemInstruction = `Show a maturity assessment grid: ${LIMITS.levels.min}–${LIMITS.levels.max} ordered levels as numbered columns from lowest to highest, and ${LIMITS.rows.min}–${LIMITS.rows.max} assessed rows, each with its current level filled step by step and an optional target level marked with the gap between them. It suits digital, data, security, process, sales or skills maturity assessments, capability baselines and readiness reviews.
Give levels in ascending order, each with a distinct name of at most ${LIMITS.levelName} characters and an optional description of at most ${LIMITS.levelDescription} characters saying what that level means; give a description for every level or for none.
For each row give a distinct name of at most ${LIMITS.rowName} characters, an optional Tabler icon (such as tabler:shield-check or tabler:database) for every row or for none, currentLevel, the exact name of its assessed level, and an optional targetLevel, the exact name of the level it aims for, at or above currentLevel. Use only assessments and targets supplied by the request; never invent levels, scores or targets, and leave targetLevel out when the request gives none.
Give currentLabel, and give targetLabel exactly when at least one row has a targetLevel. These are the key's names for assessed and aimed-for levels in the request's language, each at most ${LIMITS.keyLabel} characters (such as Current and Target). ${presentationInstruction("that names the assessment")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    levels: {
      type: "array", minItems: LIMITS.levels.min, maxItems: LIMITS.levels.max,
      items: {
        type: "object",
        properties: {
          name: { type: "string", minLength: 1, maxLength: LIMITS.levelName },
          description: { type: "string", minLength: 1, maxLength: LIMITS.levelDescription },
        },
        required: ["name"],
      },
    },
    rows: {
      type: "array", minItems: LIMITS.rows.min, maxItems: LIMITS.rows.max,
      items: {
        type: "object",
        properties: {
          name: { type: "string", minLength: 1, maxLength: LIMITS.rowName },
          icon: { type: "string" },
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
  additionalProperties: false,
};

export const options = {
  ...Object.fromEntries(["cardShape", "borderWeight", "shadow", "typography", "spacing", "iconShape", "iconSize", "iconShell", "finish"]
    .map((name) => [name, DESIGN_STYLE_OPTIONS[name]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validLevel(level, index) {
  const field = `levels[${index}]`;
  requireObject(level, field);
  requireKnownFields(level, field, responseSchema.properties.levels.items.properties);
  const description = optionalText(level.description, `${field}.description`, { max: LIMITS.levelDescription });
  return { name: requiredExactText(level.name, `${field}.name`, { max: LIMITS.levelName }), ...(description !== undefined && { description }) };
}

function levelReference(value, field, names) {
  const name = requiredExactText(value, field, { max: LIMITS.levelName });
  if (!names.includes(name)) throw new TypeError(`${field} must be the exact name of one of the levels: ${names.join(", ")}`);
  return name;
}

function validRow(row, index, names) {
  const field = `rows[${index}]`;
  requireObject(row, field);
  requireKnownFields(row, field, responseSchema.properties.rows.items.properties);
  const currentLevel = levelReference(row.currentLevel, `${field}.currentLevel`, names);
  const targetLevel = row.targetLevel === undefined ? undefined : levelReference(row.targetLevel, `${field}.targetLevel`, names);
  if (targetLevel !== undefined && names.indexOf(targetLevel) < names.indexOf(currentLevel)) {
    throw new TypeError(`${field}.targetLevel must be at or above its currentLevel`);
  }
  return {
    name: requiredText(row.name, `${field}.name`, { max: LIMITS.rowName }),
    ...(row.icon !== undefined && { icon: requiredIcon(row.icon, `${field}.icon`) }),
    currentLevel,
    ...(targetLevel !== undefined && { targetLevel }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.levels, "levels", { ...LIMITS.levels, noun: "levels" });
  const levels = value.levels.map(validLevel);
  requireDistinctText(levels.map((level) => level.name), "levels[].name");
  requireAllOrNone(levels, "description", "Give a description for every level or for none");
  const names = levels.map((level) => level.name);
  requireList(value.rows, "rows", { ...LIMITS.rows, noun: "rows" });
  const rows = value.rows.map((row, index) => validRow(row, index, names));
  requireDistinctText(rows.map((row) => row.name), "rows[].name");
  requireAllOrNone(rows, "icon", "Give an icon for every row or for none");
  const hasTargets = rows.some((row) => row.targetLevel !== undefined);
  if (!hasTargets && value.targetLabel !== undefined) throw new TypeError("targetLabel is given only when a row has a targetLevel");
  return {
    ...presentationText(value),
    levels,
    rows,
    currentLabel: requiredText(value.currentLabel, "currentLabel", { max: LIMITS.keyLabel }),
    ...(hasTargets && { targetLabel: requiredText(value.targetLabel, "targetLabel", { max: LIMITS.keyLabel }) }),
  };
}

export function render({ title, subtext, levels, rows, currentLabel, targetLabel }, { measureText, options }) {
  const names = levels.map((level) => level.name);
  const placed = rows.map((row) => ({
    name: row.name,
    icon: row.icon,
    current: names.indexOf(row.currentLevel) + 1,
    target: row.targetLevel === undefined ? undefined : names.indexOf(row.targetLevel) + 1,
  }));
  const layout = layoutMaturityGrid({ levels, rows: placed, currentLabel, targetLabel }, measureText, options);
  return {
    body: React.createElement(MaturityGridBody, { layout, levelCount: levels.length, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
