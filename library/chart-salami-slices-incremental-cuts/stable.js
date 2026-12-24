import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { SalamiSlicesBody, layoutSalamiSlices } from "./chart-salami-slices-incremental-cuts.jsx";

export const id = "chart-salami-slices-incremental-cuts";

// Every slice and what is left must be at least one part in minShareOf of the total, so each stays a visible solid.
const LIMITS = Object.freeze({ segments: { min: 2, max: 5 }, label: 14, wholeLabel: 32, remainingLabel: 22, totalLabel: 22, prefix: 3, suffix: 12, minShareOf: 40 });

export const systemInstruction = `Show a supplied whole cut down in ${LIMITS.segments.min} to ${LIMITS.segments.max} successive small cuts ("salami slicing") as a sausage log on a cutting board: each cut is a slice whose thickness is drawn to scale with its amount, set out in order beside a knife, and the log that is left is as long as the derived amount remaining. Use for budget cuts over successive quarters, scope trimmed release by release, headcount reduced in rounds, a discount eroded step by step or a reserve drawn down month by month.
Give wholeLabel, 1 to ${LIMITS.wholeLabel} characters, naming the original whole, and total, its finite amount above zero. Give segments in the order the cuts happened, each with a distinct label of 1 to ${LIMITS.label} characters naming its period or round and a value above zero, the amount cut then. Every value is in the total's quantity and unit; together they stay below the total, and each cut and the amount left are at least 1/${LIMITS.minShareOf} of the total. Give remainingLabel, 1 to ${LIMITS.remainingLabel} characters, naming what is left, and totalLabel, 1 to ${LIMITS.totalLabel} characters, naming all the cuts together. Optional prefix of 1 to ${LIMITS.prefix} characters is the common currency marker; optional suffix of 1 to ${LIMITS.suffix} characters is the common unit or magnitude. Amounts come only from the request; never invent, round or estimate numbers.
${presentationInstruction("that names what is being cut")}`;

const segmentProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    wholeLabel: { type: "string", minLength: 1, maxLength: LIMITS.wholeLabel },
    total: { type: "number", exclusiveMinimum: 0 },
    remainingLabel: { type: "string", minLength: 1, maxLength: LIMITS.remainingLabel },
    totalLabel: { type: "string", minLength: 1, maxLength: LIMITS.totalLabel },
    segments: {
      type: "array", minItems: LIMITS.segments.min, maxItems: LIMITS.segments.max,
      items: { type: "object", additionalProperties: false, properties: segmentProperties, required: ["label", "value"] },
    },
  },
  required: ["wholeLabel", "total", "remainingLabel", "totalLabel", "segments"],
};

export const options = Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

const positive = (value, path) => {
  if (!Number.isFinite(value) || value <= 0) throw new TypeError(`${path} must be a finite number above zero`);
  return value;
};

function validSegment(segment, index) {
  const path = `segments[${index}]`;
  requireObject(segment, path);
  requireKnownFields(segment, path, segmentProperties);
  return { label: requiredText(segment.label, `${path}.label`, { max: LIMITS.label }), value: positive(segment.value, `${path}.value`) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const total = positive(value.total, "total");
  const segments = requireList(value.segments, "segments", { ...LIMITS.segments, noun: "cuts" }).map(validSegment);
  requireDistinctText(segments.map((segment) => segment.label), "cut labels");
  const remaining = sumAmounts([total, ...segments.map((segment) => -segment.value)]);
  if (!Number.isFinite(remaining)) throw new TypeError("total and segments must give a finite amount left; give every value in a common larger unit or magnitude");
  segments.forEach((segment, index) => {
    if (segment.value * LIMITS.minShareOf < total) throw new TypeError(`segments[${index}].value is under 1/${LIMITS.minShareOf} of the total, too thin to draw as a slice at the shared scale`);
  });
  if (remaining * LIMITS.minShareOf < total) throw new TypeError(`segments add up to more than the total allows: what is left must be at least 1/${LIMITS.minShareOf} of the total`);
  const fields = {};
  for (const key of ["prefix", "suffix"]) {
    const text = optionalText(value[key], key, { max: LIMITS[key] });
    if (text !== undefined) fields[key] = text;
  }
  return {
    ...presentationText(value), ...fields,
    wholeLabel: requiredText(value.wholeLabel, "wholeLabel", { max: LIMITS.wholeLabel }), total,
    remainingLabel: requiredText(value.remainingLabel, "remainingLabel", { max: LIMITS.remainingLabel }),
    totalLabel: requiredText(value.totalLabel, "totalLabel", { max: LIMITS.totalLabel }),
    segments,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSalamiSlices(parameters, measureText, options, localize);
  return { body: React.createElement(SalamiSlicesBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
