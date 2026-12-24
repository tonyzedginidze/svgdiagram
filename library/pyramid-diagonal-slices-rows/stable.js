import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, optionalUnit, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText,
  requireKnownFields, requireList, requireObject, requiredIcon, requiredNumber, requiredText, sharesOf,
} from "svgdiagram-ai/kit";
import { FoldedSliceRowsBody, layoutFoldedSliceRows } from "./pyramid-diagonal-slices-rows.jsx";

export const id = "pyramid-diagonal-slices-rows";

// minShare: a scaled level's smallest share of the total, below which its band would force the pyramid past a slide.
const LIMITS = Object.freeze({
  levels: { min: 4, max: 7 },
  title: 30,
  description: 64,
  valueLabel: 24,
  unit: 8,
  minValue: 0.0001,
  maxValue: 1e12,
  minShare: 0.1,
});

const levelProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64, description: "Icon for the level, shown at the base of its slice. Supply for every level or for none." },
  value: {
    type: "number",
    minimum: LIMITS.minValue,
    maximum: LIMITS.maxValue,
    description: "The supplied positive amount for this level in the common unit, such as 22 for 22%. Supply for every level or for none.",
  },
};

export const systemInstruction = `Show ${LIMITS.levels.min} to ${LIMITS.levels.max} levels that build on each other from a base to an apex, drawn as a triangle cut into parallel diagonal paper strips: each strip rises from the triangle's base, folds over at the triangle's left edge, and continues as a horizontal row that carries the level's title, description and a large index number, so the pyramid and a readable list are one folded object. Use for a capability or technology stack, a strategy from foundations up to decisions, a maturity or skills hierarchy, a needs hierarchy, or a budget or effort split across layers that depend on the ones below.
Give the levels from the base (level 1, the bottom row) to the apex, each with a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what that level holds or delivers. Optionally give every level an icon: a Tabler icon that fits (such as tabler:cloud-computing, tabler:database, tabler:shield-lock, tabler:chart-bar or tabler:bulb) or the thesvg-color logo of a named product, company or technology, taking its -light variant when it has one; give icons for every level or none.
Only when the request supplies a positive amount for every level (a share of budget, effort, headcount or time), give each level its value, a valueLabel of 1 to ${LIMITS.valueLabel} characters naming what the values measure, and the common unit (such as % or FTE) when one is supplied; each strip's width along the base and as its row is then drawn to scale, and every level must be at least ${LIMITS.minShare * 100}% of the total. Without supplied amounts the strips are equal and show order only; never invent values, units or a valueLabel, and copy supplied numbers exactly. Level titles differ from each other.
${presentationInstruction("that names what builds toward the apex")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel, description: "What the level values measure, such as Share of AI budget. Only with values." },
    unit: { type: "string", maxLength: LIMITS.unit, description: "The supplied common unit of the values. Omit when none is supplied." },
    levels: {
      type: "array",
      minItems: LIMITS.levels.min,
      maxItems: LIMITS.levels.max,
      description: "Levels from the base (bottom row) to the apex, kept in this order.",
      items: { type: "object", additionalProperties: false, properties: levelProperties, required: ["title", "description"] },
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
    title: requiredText(level.title, `${field}.title`, { max: LIMITS.title }),
    description: requiredText(level.description, `${field}.description`, { max: LIMITS.description }),
    ...(level.icon !== undefined && { icon: requiredIcon(level.icon, `${field}.icon`) }),
    ...(level.value !== undefined && { value: requiredNumber(level.value, `${field}.value`, { min: LIMITS.minValue, max: LIMITS.maxValue }) }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const levels = requireList(value.levels, "levels", { ...LIMITS.levels, noun: "levels" }).map(validLevel);
  requireDistinctText(levels.map((level) => level.title), "level titles");
  requireAllOrNone(levels, "icon", "levels[].icon must be supplied for every level or for none");
  requireAllOrNone(levels, "value", "levels[].value must be supplied for every level or for none");
  const scaled = levels[0].value !== undefined;
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  const valueLabel = optionalText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel });
  if (!scaled && (unit !== undefined || valueLabel !== undefined)) throw new TypeError("unit and valueLabel need a value on every level");
  if (scaled && valueLabel === undefined) throw new TypeError("valueLabel must name what the level values measure");
  if (scaled) {
    const shares = sharesOf(levels.map((level) => level.value));
    const smallest = shares.findIndex((share) => share < LIMITS.minShare);
    if (smallest !== -1) {
      throw new TypeError(`levels[${smallest}].value is ${(shares[smallest] * 100).toFixed(1)}% of the total; every level must be at least ${LIMITS.minShare * 100}% to draw its strip to scale`);
    }
  }
  return {
    ...presentationText(value),
    ...(valueLabel !== undefined && { valueLabel }),
    ...(unit !== undefined && { unit }),
    levels,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFoldedSliceRows(parameters, measureText, options, localize);
  return {
    body: React.createElement(FoldedSliceRowsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
