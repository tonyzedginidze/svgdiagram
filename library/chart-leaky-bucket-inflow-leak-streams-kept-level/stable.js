import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireList, requireObject, requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { BucketBody, bucketWaterDepth, layoutBucket, leakWidths, minimumLeakWidth, minimumWaterDepth } from "./chart-leaky-bucket-inflow-leak-streams-kept-level.jsx";

export const id = "chart-leaky-bucket-inflow-leak-streams-kept-level";

const LIMITS = Object.freeze({ segments: [2, 4], label: 22, heading: 22, prefix: 3, suffix: 12 });

export const systemInstruction = `Show how much of something coming in is lost, and where, as a leaky bucket: one stream pours in, leaks fall from holes in the base, each as wide as its loss, and the water left in the bucket is what was kept. It suits customers gained and churned by reason, leads lost by stage, budget lost to waste, revenue leakage, or energy losses. Give optional prefix (1–${LIMITS.prefix} characters, the common currency marker) and optional suffix (1–${LIMITS.suffix} characters, the common unit or magnitude) only when the request states them. Give capacityLabel (1–${LIMITS.heading} characters) naming what flows in and capacity, its amount above zero. Give remainingLabel (1–${LIMITS.heading} characters) naming what is kept. Give two to four segments, the losses, in the request's order, each with a distinct label of 1–${LIMITS.label} characters and a value above zero in the same unit as capacity; together they never exceed capacity, and each loss and any positive kept amount must be large enough relative to the inflow to draw visibly. The diagram derives the kept amount and every share, so never add them yourself. Never invent amounts: every number comes from the request. ${presentationInstruction("that names what flows in and how much is kept or lost")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    capacityLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    capacity: { type: "number", exclusiveMinimum: 0 },
    remainingLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    segments: {
      type: "array",
      minItems: LIMITS.segments[0],
      maxItems: LIMITS.segments[1],
      items: {
        type: "object",
        properties: { label: { type: "string", minLength: 1, maxLength: LIMITS.label }, value: { type: "number", exclusiveMinimum: 0 } },
        required: ["label", "value"],
      },
    },
  },
  required: ["capacityLabel", "capacity", "remainingLabel", "segments"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

const positive = (value, field) => {
  const amount = requiredNumber(value, field);
  if (amount <= 0) throw new TypeError(`${field} must be a finite number above zero`);
  return amount;
};

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.segments, "segments", { min: LIMITS.segments[0], max: LIMITS.segments[1], noun: "losses" });
  const segments = value.segments.map((segment, index) => {
    const field = `segments[${index}]`;
    requireObject(segment, field);
    return { label: requiredText(segment.label, `${field}.label`, { max: LIMITS.label }), value: positive(segment.value, `${field}.value`) };
  });
  requireDistinctText(segments.map((segment) => segment.label), "Segment labels");
  const capacity = positive(value.capacity, "capacity");
  const kept = sumAmounts([capacity, ...segments.map((segment) => -segment.value)]);
  if (!Number.isFinite(kept)) throw new TypeError("segments total must be finite; give every amount in a common larger unit or magnitude");
  if (kept < 0) throw new TypeError("segments together must not exceed capacity");
  const tooSmall = leakWidths(capacity, segments).findIndex((width) => width < minimumLeakWidth);
  if (tooSmall >= 0) throw new TypeError(`segments[${tooSmall}].value is too small relative to the inflow to draw a visible stream`);
  if (kept > 0 && bucketWaterDepth(kept / capacity) < minimumWaterDepth) throw new TypeError("the kept amount is too small relative to the inflow to draw a visible water level");
  const capacityLabel = requiredText(value.capacityLabel, "capacityLabel", { max: LIMITS.heading });
  const remainingLabel = requiredText(value.remainingLabel, "remainingLabel", { max: LIMITS.heading });
  requireDistinctText([capacityLabel, remainingLabel], "capacityLabel and remainingLabel");
  const fields = {};
  for (const key of ["prefix", "suffix"]) {
    const text = optionalText(value[key], key, { max: LIMITS[key] });
    if (text !== undefined) fields[key] = text;
  }
  return { ...presentationText(value), ...fields, capacityLabel, capacity, remainingLabel, segments };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBucket(parameters, measureText, localize);
  return {
    body: React.createElement(BucketBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
