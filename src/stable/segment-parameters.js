import { requirePercentageTotal, requiredNumber } from "./chart-parameters.js";
import { optionalUnit, requireDistinctText, requireKnownFields, requireList, requiredText } from "./parameter-validation.js";
import { sumAmounts } from "../layout/amount-sum.js";

// The parts of one whole that a pie or donut draws: labelled positive amounts in one unit, with an optional prefix and
// suffix. A whole given in percent totals 100.
export const SEGMENT_LIMITS = Object.freeze({ label: 28, prefix: 3, suffix: 12 });

const segmentFields = Object.freeze({
  label: Object.freeze({ type: "string", minLength: 1, maxLength: SEGMENT_LIMITS.label }),
  value: Object.freeze({ type: "number", exclusiveMinimum: 0, description: "This part's positive amount in the shared unit, as supplied." }),
});

// The schema properties of a segments contract with min to max segments, to spread into a response schema.
export function segmentsSchema({ min = 2, max }) {
  return {
    segments: {
      type: "array", minItems: min, maxItems: max,
      items: { type: "object", additionalProperties: false, properties: segmentFields, required: Object.keys(segmentFields) },
    },
    prefix: { type: "string", maxLength: SEGMENT_LIMITS.prefix },
    suffix: { type: "string", maxLength: SEGMENT_LIMITS.suffix },
  };
}

// What an instruction says about the segments, in the schema's order.
export function segmentsInstruction({ min = 2, max }) {
  return `Give ${min} to ${max} segments in the request's order, each with a distinct label up to ${SEGMENT_LIMITS.label} characters and its positive value; all values share one unit and together make one whole. Give an optional prefix up to ${SEGMENT_LIMITS.prefix} characters and suffix up to ${SEGMENT_LIMITS.suffix} characters for that unit; when the suffix is %, the values total 100 and there is no prefix. Values come only from the request: never invent, rescale or round them, and never add a segment to complete a total. Shares are derived from the values.`;
}

// The validated segments, prefix and suffix of input, in its own shape.
export function validSegments(input, { min = 2, max }) {
  const segments = requireList(input.segments, "segments", { min, max, noun: "segments" }).map((segment, index) => {
    const field = `segments[${index}]`;
    requireKnownFields(segment, field, segmentFields);
    return {
      label: requiredText(segment.label, `${field}.label`, { max: SEGMENT_LIMITS.label }),
      value: requiredNumber(segment.value, `${field}.value`, { min: Number.MIN_VALUE }),
    };
  });
  requireDistinctText(segments.map(({ label }) => label), "segments labels");
  const values = segments.map(({ value }) => value);
  requiredNumber(sumAmounts(values), "segments total");
  const prefix = optionalUnit(input.prefix, "prefix", { max: SEGMENT_LIMITS.prefix });
  const suffix = optionalUnit(input.suffix, "suffix", { max: SEGMENT_LIMITS.suffix });
  if (suffix === "%") {
    if (prefix !== undefined) throw new TypeError("Percentage segments cannot have a prefix");
    requirePercentageTotal(values, "segments");
  }
  return { segments, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }) };
}
