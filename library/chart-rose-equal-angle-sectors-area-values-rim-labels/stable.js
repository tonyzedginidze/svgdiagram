import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredText,
} from "svgdiagram-ai/kit";
import { RoseBody, layoutRose } from "./chart-rose-equal-angle-sectors-area-values-rim-labels.jsx";

export const id = "chart-rose-equal-angle-sectors-area-values-rim-labels";

const LIMITS = Object.freeze({
  segments: { min: 4, max: 12 },
  label: 20,
  valueLabel: 40,
  prefix: 3,
  suffix: 12,
});

const segmentProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", minimum: 0 },
};

const properties = {
  segments: {
    type: "array",
    minItems: LIMITS.segments.min,
    maxItems: LIMITS.segments.max,
    items: { type: "object", additionalProperties: false, properties: segmentProperties, required: ["label", "value"] },
  },
  valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
  prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
  suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
};

export const systemInstruction = `Show ${LIMITS.segments.min} to ${LIMITS.segments.max} supplied nonnegative values of one measure as a rose (polar-area) chart: equal-angle sectors clockwise from the top in the supplied order, each sector's area exactly proportional to its value from a shared zero at the centre. It suits a cycle of periods (months, weekdays, hours) or a small set of peer categories: seasonal sales, support requests by hour band, spending by category. Give segments with label of 1–${LIMITS.label} characters and value. Give valueLabel of 1–${LIMITS.valueLabel} characters naming what the values measure in the request's terms. Optional prefix of 1–${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1–${LIMITS.suffix} characters is the supplied common unit or magnitude; omit unknown units. Keep the supplied order and exact values; never sort, round, invent values or mix incomparable quantities. Zero is valid and draws no sector; at least one value is positive. Never invent numbers, percentages, amounts or dates. ${presentationInstruction("that names the measure")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties },
  required: ["segments", "valueLabel"],
};

export const options = {
  ...Object.fromEntries(["colors", "palette", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.segments, "segments", { ...LIMITS.segments, noun: "segments" });
  const segments = value.segments.map((segment, index) => {
    const field = `segments[${index}]`;
    requireKnownFields(segment, field, segmentProperties);
    if (typeof segment.value !== "number" || !Number.isFinite(segment.value) || segment.value < 0) {
      throw new TypeError(`${field}.value must be a finite number of at least zero`);
    }
    return { label: requiredText(segment.label, `${field}.label`, { max: LIMITS.label }), value: segment.value };
  });
  requireDistinctText(segments.map((segment) => segment.label), "segments labels");
  if (!segments.some((segment) => segment.value > 0)) throw new TypeError("segments need at least one positive value");
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    segments,
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRose(parameters, measureText, options, localize);
  return {
    body: React.createElement(RoseBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
