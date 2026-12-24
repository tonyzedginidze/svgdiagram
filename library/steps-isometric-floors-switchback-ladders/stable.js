import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { FloorLaddersBody, GAP_RATIO, layoutFloorLadders } from "./steps-isometric-floors-switchback-ladders.jsx";

export const id = "steps-isometric-floors-switchback-ladders";

const LIMITS = Object.freeze({
  levels: { min: 3, max: 6 },
  label: 24,
  description: 72,
  value: 1000000,
  unit: 16,
  valueLabel: 40,
  currentLabel: 24,
});

const levelProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  value: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.value, description: "Supplied effort to climb to this level from the level below, or from the start for the first level, in unit." },
};

const markerProperties = {
  currentLevel: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Exact label of the level currently reached." },
  currentLabel: { type: "string", minLength: 1, maxLength: LIMITS.currentLabel, description: "Caption of the current level marker, such as You are here." },
};

export const systemInstruction = `Show ${LIMITS.levels.min} to ${LIMITS.levels.max} ordered levels as the floors of a building section, the first level at the bottom, each floor reached by a ladder through an opening in it that switches side from floor to floor; the height of the gap below each floor is the supplied effort to climb to that level, on one shared scale. Use for career ladders with time at each grade, certification paths with study hours, maturity models with months of work per stage, or training programs with course days per level.
Give the levels in order from the first (lowest) to the highest, each with a distinct label of 1 to ${LIMITS.label} characters naming the level, a description of 1 to ${LIMITS.description} characters saying specifically what that level expects or delivers, and a value: the effort to climb to that level from the one below (for the first level, from the start), greater than 0, in one common unit for every level. The smallest value must be at least 1/${GAP_RATIO} of the largest. Take every value from the request; never invent or estimate one.
unit (1 to ${LIMITS.unit} characters) is the unit of the values, such as hours or months. valueLabel (1 to ${LIMITS.valueLabel} characters) says what the gaps measure, such as Study hours to reach each level.
Only give a currentMarker if the request identifies the current level, for example {"currentMarker":{"currentLevel":"Associate","currentLabel":"You are here"}}. Copy currentLevel exactly from levels[].label. Preserve the supplied currentLabel caption (1 to ${LIMITS.currentLabel} characters). Name the marker in the request's language if it identifies the current level without giving a caption.
${presentationInstruction("that names the progression")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    levels: {
      type: "array",
      minItems: LIMITS.levels.min,
      maxItems: LIMITS.levels.max,
      items: { type: "object", additionalProperties: false, properties: levelProperties, required: ["label", "description", "value"] },
    },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    currentMarker: {
      type: "object",
      additionalProperties: false,
      description: "The level currently reached and the caption to display on its marker.",
      properties: markerProperties,
      required: ["currentLevel", "currentLabel"],
    },
  },
  required: ["levels", "unit", "valueLabel"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function validLevel(level, index) {
  const path = `levels[${index}]`;
  requireObject(level, path);
  requireKnownFields(level, path, levelProperties);
  const value = requiredNumber(level.value, `${path}.value`, { min: 0, max: LIMITS.value });
  if (value === 0) throw new TypeError(`${path}.value must be greater than 0: every floor is reached by a climb`);
  return {
    label: requiredText(level.label, `${path}.label`, { max: LIMITS.label }),
    description: requiredText(level.description, `${path}.description`, { max: LIMITS.description }),
    value,
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const levels = requireList(value.levels, "levels", { ...LIMITS.levels, noun: "levels" }).map(validLevel);
  requireDistinctText(levels.map((level) => level.label), "level labels");
  const values = levels.map((level) => level.value);
  if (Math.min(...values) * GAP_RATIO < Math.max(...values)) {
    throw new TypeError(`levels[].value: the smallest value must be at least 1/${GAP_RATIO} of the largest, so every gap holds a ladder on the shared scale`);
  }
  const result = {
    ...presentationText(value),
    levels,
    unit: requiredText(value.unit, "unit", { max: LIMITS.unit }),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
  };
  if (value.currentMarker !== undefined) {
    requireObject(value.currentMarker, "currentMarker");
    requireKnownFields(value.currentMarker, "currentMarker", markerProperties);
    const currentLevel = requiredExactText(value.currentMarker.currentLevel, "currentMarker.currentLevel", { max: LIMITS.label });
    if (!levels.some((level) => level.label === currentLevel)) throw new TypeError("currentMarker.currentLevel must be the exact label of one supplied level");
    result.currentMarker = {
      currentLevel,
      currentLabel: requiredText(value.currentMarker.currentLabel, "currentMarker.currentLabel", { max: LIMITS.currentLabel }),
    };
  }
  return result;
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFloorLadders(parameters, measureText, options, localize);
  return { body: React.createElement(FloorLaddersBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
