import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { AtriumEscalatorBody, layoutAtriumEscalators } from "./layers-atrium-escalator-promotions.jsx";

export const id = "layers-atrium-escalator-promotions";

const LIMITS = Object.freeze({ levels: { min: 3, max: 5 }, label: 24, flowLabel: 16, unit: 20, markValue: 1e9, figures: 8, count: 1e9 });

export const systemInstruction = `Show how each level of a ladder was filled during one period as a cutaway building: one floor per level from the entry level at the bottom to the most senior at the top, an up escalator between consecutive floors carrying one figure per unit moved up from the floor below, a queue of figures walking in through each floor's left door for units that came in from outside, and a queue walking out of its right door for units that left. A ledger beside each floor gives its count and the derived share of its fills that came up from inside. Use for internal promotion versus external hiring by job level, customers upgrading versus signing up straight into each plan tier, members moving up versus joining at each membership level, or students advancing versus enrolling into each course level.
Give unit, the plural noun for what is counted (1 to ${LIMITS.unit} characters, such as people or customers); markValue, the whole number one figure stands for, chosen so every upCount, inCount and outCount divides by it exactly and none needs more than ${LIMITS.figures} figures; upLabel, inLabel and outLabel, short distinct names for moving up from the level below, coming in from outside and leaving (1 to ${LIMITS.flowLabel} characters each, such as Promoted, Hired and Left); levels, ${LIMITS.levels.min} to ${LIMITS.levels.max} levels from the bottom (entry) to the top (most senior), each with label naming the level (1 to ${LIMITS.label} characters), count, its supplied whole number at the end of the period, inCount and outCount, the supplied whole numbers that came in from outside and that left during the period, and upCount, the supplied whole number moved up into it from the level directly below, given for every level except the first and never for the first. Use only supplied numbers; never invent, estimate or round them. The share filled from inside is derived from upCount and inCount.
${presentationInstruction("that names the ladder and the period")}`;

const flowCount = (description) => ({ type: "integer", minimum: 0, maximum: LIMITS.count, description: `${description} A whole multiple of markValue.` });
const levelProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  count: { type: "integer", minimum: 0, maximum: LIMITS.count, description: "Supplied whole number at this level at the end of the period." },
  upCount: flowCount("Supplied whole number moved up into this level from the level directly below during the period; omitted on the first level, required on every other."),
  inCount: flowCount("Supplied whole number that came into this level from outside during the period."),
  outCount: flowCount("Supplied whole number that left this level during the period."),
};
const flowLabel = (description) => ({ type: "string", minLength: 1, maxLength: LIMITS.flowLabel, description });

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun for what is counted." },
    markValue: { type: "integer", minimum: 1, maximum: LIMITS.markValue, description: `Units one figure stands for: every flow count divides by it, at most ${LIMITS.figures} figures per flow.` },
    upLabel: flowLabel("Name for moving up from the level below, such as Promoted."),
    inLabel: flowLabel("Name for coming in from outside, such as Hired."),
    outLabel: flowLabel("Name for leaving, such as Left."),
    levels: {
      type: "array", minItems: LIMITS.levels.min, maxItems: LIMITS.levels.max, description: "Entry level first, most senior last.",
      items: { type: "object", additionalProperties: false, properties: levelProperties, required: ["label", "count", "inCount", "outCount"] },
    },
  },
  required: ["unit", "markValue", "upLabel", "inLabel", "outLabel", "levels"],
};

export const options = {
  accents: { type: "colors", count: 2, label: "Moved up and came in colors", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validFlow(value, field, markValue) {
  const count = requiredNumber(value, field, { min: 0, max: LIMITS.count, integer: true });
  if (count % markValue !== 0) throw new TypeError(`${field} ${count} is not a whole number of figures at ${markValue} per figure; choose a markValue that divides every flow count`);
  if (count / markValue > LIMITS.figures) throw new TypeError(`${field} ${count} needs ${count / markValue} figures at ${markValue} per figure; choose a markValue that gives at most ${LIMITS.figures}`);
  return count;
}

function validLevel(level, index, markValue) {
  const path = `levels[${index}]`;
  requireKnownFields(level, path, levelProperties);
  if (index === 0 && level.upCount !== undefined) throw new TypeError(`${path}.upCount must be omitted: the first level has no level below it to move up from`);
  if (index > 0 && level.upCount === undefined) throw new TypeError(`${path}.upCount is required: give the number moved up from the level below, 0 when none`);
  return {
    label: requiredText(level.label, `${path}.label`, { max: LIMITS.label }),
    count: requiredNumber(level.count, `${path}.count`, { min: 0, max: LIMITS.count, integer: true }),
    ...(index > 0 && { upCount: validFlow(level.upCount, `${path}.upCount`, markValue) }),
    inCount: validFlow(level.inCount, `${path}.inCount`, markValue),
    outCount: validFlow(level.outCount, `${path}.outCount`, markValue),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const markValue = requiredNumber(value.markValue, "markValue", { min: 1, max: LIMITS.markValue, integer: true });
  const levels = requireList(value.levels, "levels", { min: LIMITS.levels.min, max: LIMITS.levels.max, noun: "levels" }).map((level, index) => validLevel(level, index, markValue));
  requireDistinctText(levels.map((level) => level.label), "level labels");
  const labels = Object.fromEntries(["upLabel", "inLabel", "outLabel"].map((field) => [field, requiredText(value[field], field, { max: LIMITS.flowLabel })]));
  requireDistinctText(Object.values(labels), "flow labels");
  return { ...presentationText(value), unit: requiredText(value.unit, "unit", { max: LIMITS.unit }), markValue, ...labels, levels };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutAtriumEscalators(parameters, measureText, options, localize);
  return { body: React.createElement(AtriumEscalatorBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
