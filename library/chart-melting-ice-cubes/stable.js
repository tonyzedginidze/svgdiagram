import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { IceCubesBody, layoutIceCubes } from "./chart-melting-ice-cubes.jsx";

export const id = "chart-melting-ice-cubes";

const LIMITS = Object.freeze({ periods: { min: 3, max: 6 }, label: 12, heading: 24, prefix: 3, suffix: 12 });

export const systemInstruction = `Show one asset eroding period after period as a row of melting ice cubes, one cube per period: each cube's volume is that period's value on the first period's scale, and the water pooled around it has an area proportional to the value lost since the first period. It suits a legacy product's declining revenue, a cash pile being spent, an expiring patent's margin, a shrinking installed base or a customer cohort that only declines.
Give periods, ${LIMITS.periods.min}–${LIMITS.periods.max} in time order, each with label (1–${LIMITS.label} characters) naming the period, such as FY2024 or Q3, and value, the asset's amount in that period: the first above zero, each later one zero or more and never above the one before. Give valueLabel (1–${LIMITS.heading} characters) naming what the ice measures, such as Licence revenue, and lostLabel (1–${LIMITS.heading} characters) naming what the water measures, such as Revenue lost. Give optional prefix (1–${LIMITS.prefix} characters, a currency marker) and optional suffix (1–${LIMITS.suffix} characters, the unit or magnitude) only when the request states them. The diagram derives every loss from the values, so never add losses yourself. Never invent periods or amounts: every number comes from the request. ${presentationInstruction("that names the eroding asset")}`;

const periodProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", minimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    periods: {
      type: "array",
      minItems: LIMITS.periods.min,
      maxItems: LIMITS.periods.max,
      items: { type: "object", additionalProperties: false, properties: periodProperties, required: ["label", "value"] },
    },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    lostLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
  },
  required: ["periods", "valueLabel", "lostLabel"],
};

export const options = Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const periods = requireList(value.periods, "periods", { ...LIMITS.periods, noun: "periods" }).map((period, index) => {
    const field = `periods[${index}]`;
    requireObject(period, field);
    requireKnownFields(period, field, periodProperties);
    return { label: requiredText(period.label, `${field}.label`, { max: LIMITS.label }), value: requiredNumber(period.value, `${field}.value`, { min: 0 }) };
  });
  if (periods[0].value <= 0) throw new TypeError("periods[0].value must be above zero, since it sets the full cube");
  periods.forEach((period, index) => {
    if (index && period.value > periods[index - 1].value) throw new TypeError(`periods[${index}].value must not rise above periods[${index - 1}].value: a melting cube never grows back`);
  });
  requireDistinctText(periods.map((period) => period.label), "period labels");
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.heading });
  const lostLabel = requiredText(value.lostLabel, "lostLabel", { max: LIMITS.heading });
  requireDistinctText([valueLabel, lostLabel], "valueLabel and lostLabel");
  const result = { ...presentationText(value), periods, valueLabel, lostLabel };
  for (const key of ["prefix", "suffix"]) {
    const text = optionalText(value[key], key, { max: LIMITS[key] });
    if (text !== undefined) result[key] = text;
  }
  return result;
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutIceCubes(parameters, measureText, options, localize);
  return { body: React.createElement(IceCubesBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
