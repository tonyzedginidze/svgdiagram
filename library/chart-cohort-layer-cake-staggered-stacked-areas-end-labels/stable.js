import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  DESIGN_STYLE_OPTIONS,
  presentationText,
  presentationInstruction,
  requireObject,
  requireKnownFields,
  requireList,
  requireDistinctText,
  requiredText,
  requiredExactText,
  requiredNumber,
  optionalUnit,
  validPeriods,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { layoutLayerCake, LayerCakeBody } from "./chart-cohort-layer-cake-staggered-stacked-areas-end-labels.jsx";

export const id = "chart-cohort-layer-cake-staggered-stacked-areas-end-labels";

const LIMITS = Object.freeze({ periods: { min: 4, max: 10 }, cohorts: { min: 3, max: 8 }, period: 12, name: 24, valueLabel: 28, prefix: 3, suffix: 12 });

export const systemInstruction = `Show how groups acquired at different times keep contributing to one additive total over equal periods, as a cohort layer cake: one stacked area per cohort, oldest at the base, each starting at its own first period, so every new cohort adds a layer on top. It suits revenue by customer cohort, active users by signup year, donations by donor cohort, or orders by first-purchase quarter.
valueLabel, 1 to ${LIMITS.valueLabel} characters, names the measure on the value axis (such as Annual revenue or Active users). Name four to ten equal periods in time order, each 1 to ${LIMITS.period} characters and none repeated. Give three to eight cohorts, oldest first; each has a distinct name of 1 to ${LIMITS.name} characters (such as Signed 2021), a start that is exactly one of the periods (the period it was acquired in), and values: one finite amount of zero or more for its start period and every later period, in order, so a cohort starting in the third of six periods has four values. The first cohort starts in the first period, and no cohort starts before the one listed above it. Never give values for periods before a cohort's start, and never omit a later period: supply 0 for a known zero. All amounts are one additive quantity in one unit; the chart derives every period total, so never supply totals. Optional prefix of 1 to ${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1 to ${LIMITS.suffix} characters is the supplied common unit or magnitude, such as M, k, or users. Never invent, round, or estimate numbers: every amount comes from the request.
${presentationInstruction("that names the cohort-built total")}`;

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const COHORT_PROPERTIES = Object.freeze({
  name: text(LIMITS.name),
  start: text(LIMITS.period),
  values: { type: "array", minItems: 1, maxItems: LIMITS.periods.max, items: { type: "number", minimum: 0 } },
});

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: text(LIMITS.valueLabel),
    periods: { type: "array", minItems: LIMITS.periods.min, maxItems: LIMITS.periods.max, items: text(LIMITS.period) },
    cohorts: {
      type: "array",
      minItems: LIMITS.cohorts.min,
      maxItems: LIMITS.cohorts.max,
      items: { type: "object", additionalProperties: false, properties: COHORT_PROPERTIES, required: Object.keys(COHORT_PROPERTIES) },
    },
    prefix: text(LIMITS.prefix),
    suffix: text(LIMITS.suffix),
  },
  required: ["valueLabel", "periods", "cohorts"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

// A cohort holds one amount from its start period through the last period, and starts no earlier than the cohort above it.
function validCohort(cohort, index, periods, earliestStart) {
  const field = `cohorts[${index}]`;
  requireObject(cohort, field);
  requireKnownFields(cohort, field, COHORT_PROPERTIES);
  const name = requiredText(cohort.name, `${field}.name`, { max: LIMITS.name });
  const start = requiredExactText(cohort.start, `${field}.start`, { max: LIMITS.period });
  const startIndex = periods.indexOf(start);
  if (startIndex < 0) throw new TypeError(`${field}.start must be exactly one of the periods: ${periods.join(", ")}`);
  if (startIndex < earliestStart) throw new TypeError(`${field}.start must not come before the start of the cohort listed above it; list cohorts oldest first`);
  const count = periods.length - startIndex;
  requireList(cohort.values, `${field}.values`, { min: count, max: count, noun: `amounts, one for ${start} and each later period` });
  const values = cohort.values.map((value, position) => requiredNumber(value, `${field}.values[${position}]`, { min: 0 }));
  return { name, start, values };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel });
  const periods = validPeriods(value.periods, { ...LIMITS.periods, maxLength: LIMITS.period });
  requireList(value.cohorts, "cohorts", { ...LIMITS.cohorts, noun: "cohorts" });
  const cohorts = [];
  value.cohorts.forEach((cohort, index) => {
    cohorts.push(validCohort(cohort, index, periods, index ? periods.indexOf(cohorts[index - 1].start) : 0));
  });
  if (cohorts[0].start !== periods[0]) throw new TypeError(`cohorts[0].start must be the first period, ${periods[0]}; leave out periods before any cohort starts`);
  requireDistinctText(cohorts.map((cohort) => cohort.name), "cohorts[].name");
  periods.forEach((period, index) => {
    const total = sumAmounts(cohorts.map(cohort => cohort.values[index - periods.indexOf(cohort.start)] ?? 0));
    if (!Number.isFinite(total)) throw new TypeError(`cohort amounts for ${period} must sum to a finite total`);
  });
  if (!cohorts.some((cohort) => cohort.values.some((amount) => amount > 0))) throw new TypeError("At least one cohort amount must be above zero");
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    valueLabel,
    periods,
    cohorts,
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutLayerCake(parameters, measureText, options, localize);
  return { body: React.createElement(LayerCakeBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
