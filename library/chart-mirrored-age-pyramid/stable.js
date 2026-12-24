import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { MirroredAgePyramidBody, layoutMirroredAgePyramid } from "./chart-mirrored-age-pyramid.jsx";

export const id = "chart-mirrored-age-pyramid";

const LIMITS = Object.freeze({
  levels: [6, 12],
  label: 14,
  sideLabel: 24,
  periodLabel: 16,
  unit: 16,
  amount: 1000000000,
});

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const amount = { type: "number", minimum: 0, maximum: LIMITS.amount };

const pairProperties = { before: amount, after: amount };
const pairSchema = { type: "object", additionalProperties: false, properties: pairProperties, required: ["before", "after"] };
const levelProperties = { label: text(LIMITS.label), left: pairSchema, right: pairSchema };
const levelSchema = { type: "object", additionalProperties: false, properties: levelProperties, required: ["label", "left", "right"] };

export const systemInstruction = `Show an ordered banded population split into two sides and compared across two periods, as a mirrored pyramid: each band's left and right values extend outward from a central label spine on one shared scale, the current period as bars and the earlier period as a stepped outline, with side and overall totals computed from the values. It suits workforce or customer age structure by gender or business unit, population pyramids, membership by tenure band, and patient mix by age.
leftLabel and rightLabel (up to ${LIMITS.sideLabel} characters) name the two sides, such as Men and Women or two business units. beforeLabel names the earlier period and afterLabel the current one (up to ${LIMITS.periodLabel} characters each, such as 2021 and 2026). unit (up to ${LIMITS.unit} characters) names the common unit of every value, such as employees, customers or % of staff.
levels holds ${LIMITS.levels[0]}–${LIMITS.levels[1]} bands in drawing order from top to bottom, oldest or highest band first and youngest or lowest last. Each level has label (the band, up to ${LIMITS.label} characters, such as 55+, 30–34 or Under 25), left and right, each with before and after: nonnegative numbers in the unit, at most ${LIMITS.amount}. For percentages use percentage points (12.5 for 12.5%). Every band needs all four values from the request; never invent, estimate or rebalance numbers, and never add bands the request does not supply. ${presentationInstruction("that names the population and the two periods")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    leftLabel: text(LIMITS.sideLabel),
    rightLabel: text(LIMITS.sideLabel),
    beforeLabel: text(LIMITS.periodLabel),
    afterLabel: text(LIMITS.periodLabel),
    unit: text(LIMITS.unit),
    levels: { type: "array", minItems: LIMITS.levels[0], maxItems: LIMITS.levels[1], items: levelSchema },
  },
  required: ["leftLabel", "rightLabel", "beforeLabel", "afterLabel", "unit", "levels"],
};

export const options = {
  accents: { type: "colors", count: 2, label: "Side colors", optional: true },
};

function validPair(value, field) {
  requireObject(value, field);
  requireKnownFields(value, field, pairProperties);
  return {
    before: requiredNumber(value.before, `${field}.before`, { min: 0, max: LIMITS.amount }),
    after: requiredNumber(value.after, `${field}.after`, { min: 0, max: LIMITS.amount }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const leftLabel = requiredText(value.leftLabel, "leftLabel", { max: LIMITS.sideLabel });
  const rightLabel = requiredText(value.rightLabel, "rightLabel", { max: LIMITS.sideLabel });
  requireDistinctText([leftLabel, rightLabel], "leftLabel and rightLabel");
  const beforeLabel = requiredText(value.beforeLabel, "beforeLabel", { max: LIMITS.periodLabel });
  const afterLabel = requiredText(value.afterLabel, "afterLabel", { max: LIMITS.periodLabel });
  requireDistinctText([beforeLabel, afterLabel], "beforeLabel and afterLabel");
  const unit = requiredText(value.unit, "unit", { max: LIMITS.unit });
  const levels = requireList(value.levels, "levels", { min: LIMITS.levels[0], max: LIMITS.levels[1], noun: "bands" }).map((level, index) => {
    const field = `levels[${index}]`;
    requireObject(level, field);
    requireKnownFields(level, field, levelProperties);
    return {
      label: requiredText(level.label, `${field}.label`, { max: LIMITS.label }),
      left: validPair(level.left, `${field}.left`),
      right: validPair(level.right, `${field}.right`),
    };
  });
  requireDistinctText(levels.map((level) => level.label), "levels.label");
  return { ...presentationText(value), leftLabel, rightLabel, beforeLabel, afterLabel, unit, levels };
}

export function render(parameters, { measureText, options: renderOptions = {}, label: localize = englishLabels }) {
  const layout = layoutMirroredAgePyramid(parameters, measureText, localize);
  return {
    body: React.createElement(MirroredAgePyramidBody, { layout, accents: renderOptions.accents }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
