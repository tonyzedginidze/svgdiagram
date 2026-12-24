import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalTimeLabel, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { HighJumpBody, layoutHighJump } from "./chart-high-jump-raising-bar.jsx";

export const id = "chart-high-jump-raising-bar";

const LIMITS = Object.freeze({ periods: { min: 3, max: 6 }, label: 12, targetLabel: 24, valueLabel: 28, prefix: 3, suffix: 12 });

export const systemInstruction = `Show a standard reset each period against the actual result as a row of high-jump stands, one per period left to right: each stand's crossbar rests at that period's standard on uprights graduated in one shared value scale, and a flight arc peaks at the period's actual result, clearing the bar when the result is at or above it and passing under it when below, with the margin derived. Use for a higher-is-better standard raised or reset over time: a hiring bar against candidate scores, a minimum quality score against audit results, a sales threshold against bookings, a pass mark against average exam scores.
Give ${LIMITS.periods.min} to ${LIMITS.periods.max} periods oldest first, each with a label of 1 to ${LIMITS.label} characters (a year, quarter or month as written, such as 2024 or Q3 2025), a target: the standard set for that period, and a value: the actual result, both finite numbers taken from the request in the same unit and magnitude. targetLabel (1 to ${LIMITS.targetLabel} characters) names the standard, such as Minimum hiring score; valueLabel (1 to ${LIMITS.valueLabel} characters) names the result, such as Average score of hires. Never invent or estimate a standard, a result or a period; margins are derived.
Optional prefix up to ${LIMITS.prefix} characters (such as $) and suffix up to ${LIMITS.suffix} characters (such as M, % or points) preserve the supplied unit; omit an unknown unit.
${presentationInstruction("that names the standard being raised")}`;

const periodProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  target: { type: "number" },
  value: { type: "number" },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    periods: {
      type: "array", minItems: LIMITS.periods.min, maxItems: LIMITS.periods.max,
      items: { type: "object", additionalProperties: false, properties: periodProperties, required: ["label", "target", "value"] },
    },
    targetLabel: { type: "string", minLength: 1, maxLength: LIMITS.targetLabel },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
  },
  required: ["periods", "targetLabel", "valueLabel"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validPeriod(period, index) {
  const path = `periods[${index}]`;
  requireObject(period, path);
  requireKnownFields(period, path, periodProperties);
  const label = optionalTimeLabel(period.label, `${path}.label`, { max: LIMITS.label });
  if (label === undefined) throw new TypeError(`${path}.label is required: give the period's year, quarter or month as written`);
  return { label, target: requiredNumber(period.target, `${path}.target`), value: requiredNumber(period.value, `${path}.value`) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const periods = requireList(value.periods, "periods", { ...LIMITS.periods, noun: "periods" }).map(validPeriod);
  requireDistinctText(periods.map((period) => period.label), "period labels");
  const targetLabel = requiredText(value.targetLabel, "targetLabel", { max: LIMITS.targetLabel });
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel });
  requireDistinctText([targetLabel, valueLabel], "targetLabel and valueLabel");
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    periods,
    targetLabel,
    valueLabel,
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutHighJump(parameters, measureText, options, localize);
  return { body: React.createElement(HighJumpBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
