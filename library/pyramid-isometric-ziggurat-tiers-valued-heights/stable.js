import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { MIN_TIER_RATIO, ZigguratBody, layoutZiggurat } from "./pyramid-isometric-ziggurat-tiers-valued-heights.jsx";

export const id = "pyramid-isometric-ziggurat-tiers-valued-heights";

const LIMITS = Object.freeze({ levels: { min: 4, max: 8 }, title: 24, description: 64, valueLabel: 24, prefix: 3, suffix: 12 });

export const systemInstruction = `Show ${LIMITS.levels.min} to ${LIMITS.levels.max} levels as a stepped square pyramid seen corner-on: each level a solid square tier set back from the one below so a ledge shows on both visible faces, each tier exactly as tall as its supplied value on one shared scale, with every level's title, value and description beside the pyramid, alternating left and right, on a leader from its ledge. Use for maturity models, a hierarchy of needs with weights or spend per level, a layered strategy with effort per layer, or a capability stack with headcount per layer.
Give the levels from the base (first) to the top (last), each with a distinct title of 1 to ${LIMITS.title} characters, its positive value, and a description of 1 to ${LIMITS.description} characters saying specifically what that level involves, using the request's facts and your own knowledge. All values share one unit; every value is at least ${MIN_TIER_RATIO * 100}% of the largest so its tier stays visible. Give valueLabel, 1 to ${LIMITS.valueLabel} characters, naming what the tier heights measure (such as 2026 budget or Weight in score), and an optional prefix up to ${LIMITS.prefix} characters and suffix up to ${LIMITS.suffix} characters for the unit. Values come only from the request: never invent, rescale or round them. The footprints narrow evenly and only show order.
${presentationInstruction("that names the hierarchy and what its heights measure")}`;

const levelProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  value: { type: "number", exclusiveMinimum: 0, description: "This level's positive amount in the shared unit, as supplied; its tier is this tall on the shared scale." },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    levels: {
      type: "array", minItems: LIMITS.levels.min, maxItems: LIMITS.levels.max, description: "Levels from the base to the top, in order.",
      items: { type: "object", additionalProperties: false, properties: levelProperties, required: ["title", "value", "description"] },
    },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    prefix: { type: "string", maxLength: LIMITS.prefix },
    suffix: { type: "string", maxLength: LIMITS.suffix },
  },
  required: ["levels", "valueLabel"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  colors: DESIGN_STYLE_OPTIONS.colors,
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function validLevel(level, index) {
  const path = `levels[${index}]`;
  requireKnownFields(level, path, levelProperties);
  return {
    title: requiredText(level.title, `${path}.title`, { max: LIMITS.title }),
    value: requiredNumber(level.value, `${path}.value`, { min: Number.MIN_VALUE }),
    description: requiredText(level.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const levels = requireList(input.levels, "levels", { ...LIMITS.levels, noun: "levels" }).map(validLevel);
  requireDistinctText(levels.map(({ title }) => title), "level titles");
  const largest = Math.max(...levels.map(({ value }) => value));
  levels.forEach(({ title, value }, index) => {
    if (value < largest * MIN_TIER_RATIO) throw new TypeError(`levels[${index}] "${title}" is under ${MIN_TIER_RATIO * 100}% of the largest value, so its tier would be too thin to see`);
  });
  const valueLabel = requiredText(input.valueLabel, "valueLabel", { max: LIMITS.valueLabel });
  const prefix = optionalUnit(input.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(input.suffix, "suffix", { max: LIMITS.suffix });
  return { ...presentationText(input), levels, valueLabel, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }) };
}

export function render(parameters, { measureText, options: chosen = {}, label: localize = englishLabels }) {
  const layout = layoutZiggurat(parameters, measureText, chosen, localize);
  return { body: React.createElement(ZigguratBody, { layout, options: chosen }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
