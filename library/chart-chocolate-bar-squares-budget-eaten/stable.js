import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, decimalIntegerGrid, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields,
  requireList, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { BAR, ChocolateBarBody, barRows, layoutChocolateBar } from "./chart-chocolate-bar-squares-budget-eaten.jsx";

export const id = "chart-chocolate-bar-squares-budget-eaten";

const LIMITS = Object.freeze({ segments: { min: 2, max: 5 }, label: 16, wholeLabel: 26, remainingLabel: 18, prefix: 3, suffix: 12 });

export const systemInstruction = `Show who used up a shared whole as a chocolate bar of equal squares, one square per supplied unit, pulled half out of its wrapper: each consumer's share lies in front of the bar as a piece broken off with that many squares, and the squares still on the bar are what is left. It suits a budget eaten by teams, a quarter's capacity taken by projects, cloud credits used by services, a contingency spent by workstreams or holiday allowance taken by people.
Give wholeLabel, 1 to ${LIMITS.wholeLabel} characters, naming the whole, and total, its amount above zero. Give unitValue, the amount one square stands for: total must be ${BAR.squares.min} to ${BAR.squares.max} squares of unitValue, a count that divides into ${BAR.rows.join(", ")} equal rows of ${BAR.columns.min} to ${BAR.columns.max} squares. Give segments, ${LIMITS.segments.min} to ${LIMITS.segments.max} consumers in the request's order, each with a distinct label of 1 to ${LIMITS.label} characters naming it and a value above zero, the amount it used, a whole multiple of unitValue; together the values are at most total. Give remainingLabel, 1 to ${LIMITS.remainingLabel} characters, naming the derived amount left; never add that amount yourself. Optional prefix of 1 to ${LIMITS.prefix} characters is the common currency marker; optional suffix of 1 to ${LIMITS.suffix} characters is the common unit or magnitude. Amounts come only from the request; never invent, round or estimate numbers.
${presentationInstruction("that names the whole being used up")}`;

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
    unitValue: { type: "number", exclusiveMinimum: 0 },
    remainingLabel: { type: "string", minLength: 1, maxLength: LIMITS.remainingLabel },
    segments: {
      type: "array", minItems: LIMITS.segments.min, maxItems: LIMITS.segments.max,
      items: { type: "object", additionalProperties: false, properties: segmentProperties, required: ["label", "value"] },
    },
  },
  required: ["wholeLabel", "total", "unitValue", "remainingLabel", "segments"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Wrapper", optional: true },
};

function positive(value, field) {
  const number = requiredNumber(value, field);
  if (number <= 0) throw new TypeError(`${field} must be a finite number above zero`);
  return number;
}

function validSegment(segment, index) {
  const path = `segments[${index}]`;
  requireObject(segment, path);
  requireKnownFields(segment, path, segmentProperties);
  return { label: requiredText(segment.label, `${path}.label`, { max: LIMITS.label }), value: positive(segment.value, `${path}.value`) };
}

// Whole squares: the total's and each consumer's count of unitValue, exact on the values' common decimal grid.
function checkSquares(total, unitValue, segments) {
  const [whole, unit, ...used] = decimalIntegerGrid([total, unitValue, ...segments.map((segment) => segment.value)]).values;
  if (whole % unit !== 0n) throw new TypeError("total must be a whole multiple of unitValue, so every square stands for the same amount");
  used.forEach((amount, index) => {
    if (amount % unit !== 0n) throw new TypeError(`segments[${index}].value must be a whole multiple of unitValue, so it breaks off whole squares`);
  });
  const count = whole / unit;
  if (count < BigInt(BAR.squares.min) || count > BigInt(BAR.squares.max)) throw new TypeError(`total must be ${BAR.squares.min}–${BAR.squares.max} squares of unitValue; it is ${count}`);
  if (!barRows(Number(count))) throw new TypeError(`total is ${count} squares, which do not divide into ${BAR.rows.join(", ")} equal rows of ${BAR.columns.min}–${BAR.columns.max}; choose a unitValue that does`);
  if (used.reduce((sum, amount) => sum + amount, 0n) > whole) throw new TypeError("segments together must not exceed total");
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const total = positive(value.total, "total"), unitValue = positive(value.unitValue, "unitValue");
  const segments = requireList(value.segments, "segments", { ...LIMITS.segments, noun: "consumers" }).map(validSegment);
  requireDistinctText(segments.map((segment) => segment.label), "consumer labels");
  checkSquares(total, unitValue, segments);
  const fields = {};
  for (const key of ["prefix", "suffix"]) {
    const text = optionalText(value[key], key, { max: LIMITS[key] });
    if (text !== undefined) fields[key] = text;
  }
  return {
    ...presentationText(value), ...fields,
    wholeLabel: requiredText(value.wholeLabel, "wholeLabel", { max: LIMITS.wholeLabel }), total, unitValue,
    remainingLabel: requiredText(value.remainingLabel, "remainingLabel", { max: LIMITS.remainingLabel }),
    segments,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutChocolateBar(parameters, measureText, options, localize);
  return { body: React.createElement(ChocolateBarBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
