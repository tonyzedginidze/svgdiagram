import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { LeaningLadderBody, layoutLeaningLadder } from "./steps-leaning-ladder-rungs.jsx";

export const id = "steps-leaning-ladder-rungs";

const LIMITS = Object.freeze({
  levels: { min: 3, max: 7 },
  label: 24,
  description: 72,
  currentLabel: 24,
});

const levelProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

const markerProperties = {
  currentLevel: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Exact label of the level currently reached." },
  currentLabel: { type: "string", minLength: 1, maxLength: LIMITS.currentLabel, description: "Caption of the current level marker, such as You are here." },
};

export const systemInstruction = `Show ${LIMITS.levels.min} to ${LIMITS.levels.max} ordered levels as the rungs of a ladder leaning against a wall: each level's numbered title hangs on a plate from its rung, its note sits on the wall beside it, and the lowest rung is the first level. Use for career ladders, maturity levels, capability or certification levels, customer or partner tiers, or any progression climbed one level at a time.
Give the levels in order from the lowest, first level to the highest, each with a distinct label of 1 to ${LIMITS.label} characters naming the level and a description of 1 to ${LIMITS.description} characters saying specifically what that level expects or delivers. Rungs are evenly spaced and show order only.
Only give a currentMarker if the request identifies the current level, for example {"currentMarker":{"currentLevel":"Practitioner","currentLabel":"You are here"}}. Copy currentLevel exactly from levels[].label. Preserve the supplied currentLabel caption (1 to ${LIMITS.currentLabel} characters). Name the marker in the request's language if it identifies the current level without giving a caption.
${presentationInstruction("that names the ladder")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    levels: {
      type: "array",
      minItems: LIMITS.levels.min,
      maxItems: LIMITS.levels.max,
      items: { type: "object", additionalProperties: false, properties: levelProperties, required: ["label", "description"] },
    },
    currentMarker: {
      type: "object",
      additionalProperties: false,
      description: "The level currently reached and the caption to display on its marker.",
      properties: markerProperties,
      required: ["currentLevel", "currentLabel"],
    },
  },
  required: ["levels"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function validLevel(level, index) {
  const field = `levels[${index}]`;
  requireObject(level, field);
  requireKnownFields(level, field, levelProperties);
  return {
    label: requiredText(level.label, `${field}.label`, { max: LIMITS.label }),
    description: requiredText(level.description, `${field}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const levels = requireList(value.levels, "levels", { ...LIMITS.levels, noun: "levels" }).map(validLevel);
  requireDistinctText(levels.map((level) => level.label), "level labels");
  const result = { ...presentationText(value), levels };
  if (value.currentMarker !== undefined) {
    requireObject(value.currentMarker, "currentMarker");
    requireKnownFields(value.currentMarker, "currentMarker", markerProperties);
    const currentLevel = requiredExactText(value.currentMarker.currentLevel, "currentMarker.currentLevel", { max: LIMITS.label });
    if (!levels.some((level) => level.label === currentLevel)) {
      throw new TypeError("currentMarker.currentLevel must be the exact label of one supplied level");
    }
    result.currentMarker = {
      currentLevel,
      currentLabel: requiredText(value.currentMarker.currentLabel, "currentMarker.currentLabel", { max: LIMITS.currentLabel }),
    };
  }
  return result;
}

export function render(parameters, { measureText, options }) {
  const layout = layoutLeaningLadder(parameters, measureText, options);
  return {
    body: React.createElement(LeaningLadderBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
