import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { UnitCubeSeverityPyramidBody, layoutUnitCubeSeverityPyramid } from "./pyramid-isometric-unit-cube-severity-ratio.jsx";

export const id = "pyramid-isometric-unit-cube-severity-ratio";

const LIMITS = Object.freeze({ levels: { min: 3, max: 5 }, label: 32, description: 64, unit: 20, markValue: 1e9, levelCubes: 100, totalCubes: 180 });

export const systemInstruction = `Show how often events of each severity happen as a stepped pyramid of unit cubes: the most severe, rarest level on top and the most frequent, least severe at the base. Each level is one layer holding exactly as many cubes as its count divided by markValue, and every level shows its ratio to the top level. Use for any severity or frequency ratio: safety incidents from fatalities down to unsafe acts, software defects from outages down to cosmetic bugs, support tickets from escalations down to how-to questions, security alerts from breaches down to blocked probes.
Give unit, the plural noun for what is counted (1 to ${LIMITS.unit} characters, such as incidents or tickets); markValue, the whole number of events one cube stands for, chosen so every count divides by it exactly, no level needs more than ${LIMITS.levelCubes} cubes and all levels together at most ${LIMITS.totalCubes}; levels, ${LIMITS.levels.min} to ${LIMITS.levels.max} levels from the most severe at the top to the least severe at the base, each with label naming the severity (1 to ${LIMITS.label} characters), count, the supplied whole number of events at that level, larger at each level below than at the one above, and description, a short phrase saying what counts at that level (1 to ${LIMITS.description} characters). Use only supplied counts; never invent, estimate or round them. Ratios are derived from the counts.
${presentationInstruction("that names what is counted and the ratio it shows")}`;

const levelProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  count: { type: "integer", minimum: 1, description: "Supplied whole number of events at this level; a whole multiple of markValue, larger than the level above." },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun for what is counted." },
    markValue: { type: "integer", minimum: 1, maximum: LIMITS.markValue, description: `Events one cube stands for: every count divides by it, at most ${LIMITS.levelCubes} cubes per level and ${LIMITS.totalCubes} in all.` },
    levels: {
      type: "array", minItems: LIMITS.levels.min, maxItems: LIMITS.levels.max, description: "Most severe level first, least severe (most frequent) last.",
      items: { type: "object", additionalProperties: false, properties: levelProperties, required: ["label", "count", "description"] },
    },
  },
  required: ["unit", "markValue", "levels"],
};

export const options = {
  accent: { type: "color", label: "Cube accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validLevel(level, index, markValue, above) {
  const path = `levels[${index}]`;
  requireKnownFields(level, path, levelProperties);
  const count = requiredNumber(level.count, `${path}.count`, { min: 1, integer: true });
  if (count % markValue !== 0) throw new TypeError(`${path}.count ${count} is not a whole number of cubes at ${markValue} per cube; choose a markValue that divides every count`);
  if (count / markValue > LIMITS.levelCubes) throw new TypeError(`${path}.count ${count} needs ${count / markValue} cubes at ${markValue} per cube; choose a markValue that gives at most ${LIMITS.levelCubes}`);
  if (above && count <= above.count) throw new TypeError(`${path}.count ${count} must be larger than the level above (${above.count}): list levels from the rarest, most severe at the top to the most frequent at the base`);
  return {
    label: requiredText(level.label, `${path}.label`, { max: LIMITS.label }), count, description: requiredText(level.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const markValue = requiredNumber(value.markValue, "markValue", { min: 1, max: LIMITS.markValue, integer: true });
  const levels = [];
  requireList(value.levels, "levels", { min: LIMITS.levels.min, max: LIMITS.levels.max, noun: "levels" }).forEach((level, index) => levels.push(validLevel(level, index, markValue, levels[index - 1])));
  const cubes = levels.reduce((sum, level) => sum + level.count / markValue, 0);
  if (cubes > LIMITS.totalCubes) throw new TypeError(`levels need ${cubes} cubes at ${markValue} per cube; choose a markValue that gives at most ${LIMITS.totalCubes} in all`);
  requireDistinctText(levels.map((level) => level.label), "level labels");
  return { ...presentationText(value), unit: requiredText(value.unit, "unit", { max: LIMITS.unit }), markValue, levels };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutUnitCubeSeverityPyramid(parameters, measureText, options, localize);
  return { body: React.createElement(UnitCubeSeverityPyramidBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
