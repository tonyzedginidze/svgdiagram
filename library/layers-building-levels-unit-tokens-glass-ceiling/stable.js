import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { GlassCeilingBuildingBody, glassBoundaries, layoutGlassCeilingBuilding } from "./layers-building-levels-unit-tokens-glass-ceiling.jsx";

export const id = "layers-building-levels-unit-tokens-glass-ceiling";

const LIMITS = Object.freeze({ levels: { min: 4, max: 6 }, label: 24, groupLabel: 16, unit: 20, markValue: 1e9, rowTokens: 20 });

export const systemInstruction = `Show how two groups are represented at each level of a ladder as a cutaway building: one storey per level from the entry level at the bottom to the most senior at the top, each storey holding one row of unit tokens per group, so the share at every level is countable. The floor between the two levels where the tracked group's share falls the most is drawn as a pane of glass, with the fall stated. Use for representation by seniority, promotion pipelines, customer tiers from free to enterprise, or membership levels from trial to top tier.
Give unit, the plural noun for what is counted (1 to ${LIMITS.unit} characters, such as people or accounts); markValue, the whole number one token stands for, chosen so every count divides by it exactly and no row needs more than ${LIMITS.rowTokens} tokens; trackedLabel, the name of the group whose share is followed (1 to ${LIMITS.groupLabel} characters, such as Women); otherLabel, the name of everyone else (1 to ${LIMITS.groupLabel} characters, such as Men); levels, ${LIMITS.levels.min} to ${LIMITS.levels.max} levels from the bottom (entry) to the top (most senior), each with label naming the level (1 to ${LIMITS.label} characters), trackedCount and otherCount, the supplied whole numbers in each group at that level. The tracked share must fall at least once going up. Use only supplied counts; never invent, estimate or round them. Shares and the fall are derived from the counts.
${presentationInstruction("that names the groups and the ladder")}`;

const levelProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  trackedCount: { type: "integer", minimum: 0, description: "Supplied whole number of the tracked group at this level; a whole multiple of markValue." },
  otherCount: { type: "integer", minimum: 0, description: "Supplied whole number of everyone else at this level; a whole multiple of markValue." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun for what is counted." },
    markValue: { type: "integer", minimum: 1, maximum: LIMITS.markValue, description: `Members one token stands for: every count divides by it, at most ${LIMITS.rowTokens} tokens per row.` },
    trackedLabel: { type: "string", minLength: 1, maxLength: LIMITS.groupLabel, description: "Name of the group whose share is followed." },
    otherLabel: { type: "string", minLength: 1, maxLength: LIMITS.groupLabel, description: "Name of everyone else." },
    levels: {
      type: "array", minItems: LIMITS.levels.min, maxItems: LIMITS.levels.max, description: "Entry level first, most senior last.",
      items: { type: "object", additionalProperties: false, properties: levelProperties, required: ["label", "trackedCount", "otherCount"] },
    },
  },
  required: ["unit", "markValue", "trackedLabel", "otherLabel", "levels"],
};

export const options = {
  accent: { type: "color", label: "Tracked group accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validCount(value, field, markValue) {
  const count = requiredNumber(value, field, { min: 0, integer: true });
  if (count % markValue !== 0) throw new TypeError(`${field} ${count} is not a whole number of tokens at ${markValue} per token; choose a markValue that divides every count`);
  if (count / markValue > LIMITS.rowTokens) throw new TypeError(`${field} ${count} needs ${count / markValue} tokens at ${markValue} per token; choose a markValue that gives at most ${LIMITS.rowTokens}`);
  return count;
}

function validLevel(level, index, markValue) {
  const path = `levels[${index}]`;
  requireKnownFields(level, path, levelProperties);
  const trackedCount = validCount(level.trackedCount, `${path}.trackedCount`, markValue), otherCount = validCount(level.otherCount, `${path}.otherCount`, markValue);
  if (trackedCount + otherCount === 0) throw new TypeError(`${path} has no members, so its share is undefined; give at least one count above zero`);
  return { label: requiredText(level.label, `${path}.label`, { max: LIMITS.label }), trackedCount, otherCount };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const markValue = requiredNumber(value.markValue, "markValue", { min: 1, max: LIMITS.markValue, integer: true });
  const levels = requireList(value.levels, "levels", { min: LIMITS.levels.min, max: LIMITS.levels.max, noun: "levels" }).map((level, index) => validLevel(level, index, markValue));
  requireDistinctText(levels.map((level) => level.label), "level labels");
  if (!glassBoundaries(levels).length) throw new TypeError("the tracked share never falls from one level to the next, so there is no glass ceiling to mark; list levels from entry to most senior");
  const trackedLabel = requiredText(value.trackedLabel, "trackedLabel", { max: LIMITS.groupLabel }), otherLabel = requiredText(value.otherLabel, "otherLabel", { max: LIMITS.groupLabel });
  requireDistinctText([trackedLabel, otherLabel], "group labels");
  return { ...presentationText(value), unit: requiredText(value.unit, "unit", { max: LIMITS.unit }), markValue, trackedLabel, otherLabel, levels };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutGlassCeilingBuilding(parameters, measureText, options, localize);
  return { body: React.createElement(GlassCeilingBuildingBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
