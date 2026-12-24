import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireKnownFields, requireObject, requiredNumber,
  requiredText, seriesSchema, validSeries,
} from "svgdiagram-ai/kit";
import { BRICK_LIMITS, MaturityWallBody, brickCounts, layoutMaturityWall } from "./chart-maturity-wall-bricks.jsx";

export const id = "chart-maturity-wall-bricks";

const LIMITS = Object.freeze({ periods: [4, 8], series: [1, 4], prefix: 3, suffix: 8, referenceLabel: 24, unitValue: 1e12 });

const seriesFields = seriesSchema({ categories: LIMITS.periods, series: LIMITS.series, nonnegative: true });
const referenceProperties = {
  value: { type: "number", exclusiveMinimum: 0, description: "Supplied level in the same magnitude as the values, drawn as a water line across the wall." },
  label: { type: "string", minLength: 1, maxLength: LIMITS.referenceLabel },
};

export const systemInstruction = `Show amounts falling due by period as a brick wall: one column of bricks per period on a shared plinth, each brick exactly one stated unit, stacked from the bottom by series in a color per series, so column height is the period's total to scale; a translucent pool of water rises to a supplied level across the wall, so the periods whose columns stand above it show at a glance, and the tallest column carries a flag. Use for debt maturities by year against available liquidity, lease expiries by year against cash, contract renewals by quarter against sales capacity, or capital calls by year against committed reserves.
Give the supplied currency prefix (up to ${LIMITS.prefix} characters, such as $ or €) and the common magnitude suffix (up to ${LIMITS.suffix} characters, such as M or bn) when applicable, and unitValue, the amount one brick stands for in that magnitude, chosen so every value is a whole number of bricks, the tallest column is ${BRICK_LIMITS.tallest} to ${BRICK_LIMITS.bricks} bricks and no column passes ${BRICK_LIMITS.bricks}: values 150, 400 and 850 with unitValue 50 draw 3, 8 and 17 bricks.
Give ${LIMITS.periods[0]} to ${LIMITS.periods[1]} categories, the period labels in chronological order, up to 24 characters each. Give ${LIMITS.series[0]} to ${LIMITS.series[1]} series in the order they stack from the bottom, each with a distinct name of up to 28 characters naming the kind of amount, such as Term loan or Senior notes, and values, one supplied amount per category in the same order, 0 where nothing falls due.
Give referenceLine, the supplied level the amounts are measured against: its value in the same magnitude, up to ${BRICK_LIMITS.bricks} bricks, and label (1 to ${LIMITS.referenceLabel} characters), such as Available liquidity.
Use only supplied amounts and levels; never invent, estimate or round them.
${presentationInstruction("that names what falls due")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", maxLength: LIMITS.prefix },
    suffix: { type: "string", maxLength: LIMITS.suffix },
    unitValue: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.unitValue, description: "Amount one brick stands for, in the same magnitude as the values; every value is a whole number of bricks." },
    ...seriesFields,
    referenceLine: { type: "object", additionalProperties: false, properties: referenceProperties, required: ["value", "label"] },
  },
  required: ["unitValue", "categories", "series", "referenceLine"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const unitValue = requiredNumber(value.unitValue, "unitValue", { min: 0, max: LIMITS.unitValue });
  if (unitValue <= 0) throw new TypeError("unitValue must be above 0");
  const { categories, series } = validSeries(value, { categories: LIMITS.periods, series: LIMITS.series, nonnegative: true, additive: true });
  value.series.forEach((entry, index) => requireKnownFields(entry, `series[${index}]`, seriesFields.series.items.properties));
  requireObject(value.referenceLine, "referenceLine");
  requireKnownFields(value.referenceLine, "referenceLine", referenceProperties);
  const referenceLine = {
    value: requiredNumber(value.referenceLine.value, "referenceLine.value", { min: 0 }),
    label: requiredText(value.referenceLine.label, "referenceLine.label", { max: LIMITS.referenceLabel }),
  };
  if (referenceLine.value <= 0) throw new TypeError("referenceLine.value must be above 0");
  brickCounts(unitValue, series, referenceLine.value);
  return { ...presentationText(value), ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), unitValue, categories, series, referenceLine };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMaturityWall(parameters, measureText, options, localize);
  return { body: React.createElement(MaturityWallBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
