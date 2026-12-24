import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { GrowingPiesBody, layoutGrowingPies } from "./chart-isometric-growing-pies-lifted-share-wedge.jsx";

export const id = "chart-isometric-growing-pies-lifted-share-wedge";

// minRatio: the smallest whole as a fraction of the largest, below which its pie is too small to hold a readable wedge.
// A share above maxShare wraps the pulled-out wedge round behind the rest of the pie.
const LIMITS = Object.freeze({ periods: { min: 2, max: 3 }, label: 16, valueLabel: 20, partLabel: 20, prefix: 3, unit: 8, minShare: 1, maxShare: 60, minRatio: 0.15 });

export const systemInstruction = `Show how one part's share of a whole changes as the whole grows or shrinks, as ${LIMITS.periods.min} to ${LIMITS.periods.max} projected solid pies side by side, one per period: each pie's top area is exactly its whole, and the part is a wedge pulled out of each pie whose angle is exactly its percentage share, with its derived absolute amount and the change between periods. Use it for market share against market size, a region's slice of a growing tax base, a partner's revenue split as a program grows, a product's slice of a category over years.
Give valueLabel of 1 to ${LIMITS.valueLabel} characters naming the whole (such as Market or Tax base), partLabel of 1 to ${LIMITS.partLabel} characters naming the singled-out part (such as a company or region), an optional prefix of 1 to ${LIMITS.prefix} characters (such as $) and an optional unit of 1 to ${LIMITS.unit} characters (such as B or M) shared by every whole. Give the periods oldest first, each with a distinct label of 1 to ${LIMITS.label} characters (such as 2023 or 2027 forecast; mark forecasts), its value, the whole in the unit, a positive number, and its sharePercent, the part's percentage share of that whole from ${LIMITS.minShare} to ${LIMITS.maxShare}, where 12 means 12%. The smallest whole must be at least ${LIMITS.minRatio * 100}% of the largest. Values come only from the request: never invent, rescale or round them; the part's amounts and changes are derived.
${presentationInstruction("that names the part and the whole")}`;

const periodProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0, description: "The whole in unit; drawn as the pie's top area" },
  sharePercent: { type: "number", minimum: LIMITS.minShare, maximum: LIMITS.maxShare, description: "The part's percentage share of the whole, where 12 is 12%; drawn as the wedge's angle" },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    partLabel: { type: "string", minLength: 1, maxLength: LIMITS.partLabel },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    periods: {
      type: "array",
      minItems: LIMITS.periods.min,
      maxItems: LIMITS.periods.max,
      items: { type: "object", additionalProperties: false, properties: periodProperties, required: ["label", "value", "sharePercent"] },
    },
  },
  required: ["valueLabel", "partLabel", "periods"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Part accent", optional: true },
};

function validPeriod(period, index) {
  const field = `periods[${index}]`;
  requireObject(period, field);
  requireKnownFields(period, field, periodProperties);
  const value = requiredNumber(period.value, `${field}.value`, { min: Number.MIN_VALUE });
  return {
    label: requiredText(period.label, `${field}.label`, { max: LIMITS.label }),
    value,
    sharePercent: requiredNumber(period.sharePercent, `${field}.sharePercent`, { min: LIMITS.minShare, max: LIMITS.maxShare }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const periods = requireList(value.periods, "periods", { ...LIMITS.periods, noun: "periods" }).map(validPeriod);
  requireDistinctText(periods.map((period) => period.label), "period labels");
  const values = periods.map((period) => period.value);
  if (Math.min(...values) < LIMITS.minRatio * Math.max(...values)) throw new TypeError(`the smallest periods[].value must be at least ${LIMITS.minRatio * 100}% of the largest, so every pie stays readable`);
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  return {
    ...presentationText(value),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    partLabel: requiredText(value.partLabel, "partLabel", { max: LIMITS.partLabel }),
    ...(prefix !== undefined && { prefix }),
    ...(unit !== undefined && { unit }),
    periods,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutGrowingPies(parameters, measureText, options, localize);
  return { body: React.createElement(GrowingPiesBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
