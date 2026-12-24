import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { CascadingBucketsBody, layoutCascadingBuckets } from "./chart-cascading-buckets-overflow-tiers.jsx";

export const id = "chart-cascading-buckets-overflow-tiers";

// smallestShare: the smallest bucket's volume as a share of the largest, so its opening still holds the stream.
const LIMITS = Object.freeze({ buckets: { min: 2, max: 5 }, label: 24, sourceLabel: 28, remainingLabel: 24, unit: 20, amountMax: 1e12, smallestShare: 1 / 64 });

export const systemInstruction = `Show one supplied amount paid out in strict priority as a cascade of buckets on descending shelves: the amount pours into the first bucket, each capped bucket fills up to its capacity before the excess overflows into the next, and a last, uncapped bucket holds whatever remains. Use for private-equity distribution waterfalls, creditor recovery by seniority, budget priorities funded in order, insurance layers absorbing a loss, or cash set aside for reserves before dividends.
Give sourceLabel (1 to ${LIMITS.sourceLabel} characters) naming the amount that pours in, and total, that amount, greater than 0. Give unit (1 to ${LIMITS.unit} characters), what every amount is measured in, such as USD millions or hours.
Give ${LIMITS.buckets.min} to ${LIMITS.buckets.max} capped buckets in their order of priority, each with a label (1 to ${LIMITS.label} characters) naming the tier and its capacity, the most it takes, greater than 0, in the same unit. Every capacity must be at least 1/64 of the largest of the total and the capacities. Then give remainingLabel (1 to ${LIMITS.remainingLabel} characters) naming the last, uncapped tier that takes what is left. Labels are distinct.
Take the total and every capacity from the request; never invent, estimate or round them. What each bucket receives is derived from them.
${presentationInstruction("that names what is paid out in order of priority")}`;

const bucketProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  capacity: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.amountMax },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    sourceLabel: { type: "string", minLength: 1, maxLength: LIMITS.sourceLabel, description: "Name of the amount that pours into the first bucket." },
    total: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.amountMax, description: "The supplied amount paid out through the tiers." },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "What every amount is measured in, such as USD millions." },
    buckets: {
      type: "array", minItems: LIMITS.buckets.min, maxItems: LIMITS.buckets.max, description: "Capped tiers in order of priority, each filled before the next receives anything.",
      items: { type: "object", additionalProperties: false, properties: bucketProperties, required: ["label", "capacity"] },
    },
    remainingLabel: { type: "string", minLength: 1, maxLength: LIMITS.remainingLabel, description: "Name of the last, uncapped tier that takes what remains." },
  },
  required: ["sourceLabel", "total", "unit", "buckets", "remainingLabel"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function positiveAmount(value, field) {
  const amount = requiredNumber(value, field, { min: 0, max: LIMITS.amountMax });
  if (amount === 0) throw new TypeError(`${field} must be greater than 0`);
  return amount;
}

function validBucket(bucket, index) {
  const path = `buckets[${index}]`;
  requireObject(bucket, path);
  requireKnownFields(bucket, path, bucketProperties);
  return { label: requiredText(bucket.label, `${path}.label`, { max: LIMITS.label }), capacity: positiveAmount(bucket.capacity, `${path}.capacity`) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const total = positiveAmount(value.total, "total");
  const buckets = requireList(value.buckets, "buckets", { ...LIMITS.buckets, noun: "buckets" }).map(validBucket);
  const remainingLabel = requiredText(value.remainingLabel, "remainingLabel", { max: LIMITS.remainingLabel });
  requireDistinctText([...buckets.map((bucket) => bucket.label), remainingLabel], "bucket labels");
  const largest = Math.max(total, ...buckets.map((bucket) => bucket.capacity));
  buckets.forEach((bucket, index) => {
    if (bucket.capacity < largest * LIMITS.smallestShare) {
      throw new TypeError(`buckets[${index}].capacity must be at least 1/64 of ${largest}, the largest of the total and the capacities, for its bucket to be drawn to scale`);
    }
  });
  return {
    ...presentationText(value),
    sourceLabel: requiredText(value.sourceLabel, "sourceLabel", { max: LIMITS.sourceLabel }),
    total,
    unit: requiredText(value.unit, "unit", { max: LIMITS.unit }),
    buckets,
    remainingLabel,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCascadingBuckets(parameters, measureText, options, localize);
  return { body: React.createElement(CascadingBucketsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
