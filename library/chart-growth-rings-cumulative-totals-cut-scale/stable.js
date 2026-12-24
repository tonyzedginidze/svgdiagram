import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireObject,
  requireKnownFields,
  requireList,
  requiredText,
  requiredNumber,
  requireDistinctText,
  optionalUnit,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { layoutGrowthRings, GrowthRingsBody } from "./chart-growth-rings-cumulative-totals-cut-scale.jsx";

export const id = "chart-growth-rings-cumulative-totals-cut-scale";

const LIMITS = Object.freeze({ periods: [3, 8], label: 12, valueLabel: 28, changeLabel: 20, prefix: 3, suffix: 12 });

export const systemInstruction = `Show how one running total accumulates over ${LIMITS.periods[0]} to ${LIMITS.periods[1]} ordered periods as concentric growth rings: each ring's outer radius is the total at that period's end, so its thickness is the amount added in the period, thick for strong periods and thin for lean ones. It suits customers at each year end, recurring revenue by year, installed capacity, members, or contributions to a fund. valueLabel (up to ${LIMITS.valueLabel} characters) names the running total in the request's terms, such as Customers at year end; changeLabel (up to ${LIMITS.changeLabel} characters) names the amount added in one period, such as Added in the year. periods lists the periods in time order, each with a distinct label up to ${LIMITS.label} characters and value, the finite nonnegative total at the end of that period; totals never decrease and the last is above zero. Supply totals only: the chart derives every addition, so when the request gives additions, add them up into totals and never supply both. Give prefix (up to ${LIMITS.prefix} characters, such as $) and suffix (up to ${LIMITS.suffix} characters, such as M or GW) only when the request states the totals' currency, unit or magnitude; otherwise omit them. Never invent totals or periods: every number comes from the request. ${presentationInstruction("that names the running total")}`;

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const PERIOD_PROPERTIES = { label: text(LIMITS.label), value: { type: "number", minimum: 0 } };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: text(LIMITS.valueLabel),
    changeLabel: text(LIMITS.changeLabel),
    periods: {
      type: "array",
      minItems: LIMITS.periods[0],
      maxItems: LIMITS.periods[1],
      items: { type: "object", additionalProperties: false, properties: PERIOD_PROPERTIES, required: ["label", "value"] },
    },
    prefix: text(LIMITS.prefix),
    suffix: text(LIMITS.suffix),
  },
  required: ["valueLabel", "changeLabel", "periods"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel });
  const changeLabel = requiredText(value.changeLabel, "changeLabel", { max: LIMITS.changeLabel });
  const periods = requireList(value.periods, "periods", { min: LIMITS.periods[0], max: LIMITS.periods[1], noun: "periods" }).map((period, index) => {
    requireObject(period, `periods[${index}]`);
    requireKnownFields(period, `periods[${index}]`, PERIOD_PROPERTIES);
    return {
      label: requiredText(period.label, `periods[${index}].label`, { max: LIMITS.label }),
      value: requiredNumber(period.value, `periods[${index}].value`, { min: 0 }),
    };
  });
  requireDistinctText(periods.map((period) => period.label), "period labels");
  periods.slice(1).forEach((period, index) => {
    if (period.value < periods[index].value) {
      throw new TypeError(`periods[${index + 1}].value must not be below the previous total: a running total never decreases`);
    }
    requiredNumber(sumAmounts([period.value, -periods[index].value]), `amount added in periods[${index + 1}]`, { min: 0 });
  });
  if (!(periods.at(-1).value > 0)) throw new TypeError("The last period's total must be above zero");
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return { ...presentationText(value), valueLabel, changeLabel, periods, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }) };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutGrowthRings(parameters, measureText, localize);
  return {
    body: React.createElement(GrowthRingsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
