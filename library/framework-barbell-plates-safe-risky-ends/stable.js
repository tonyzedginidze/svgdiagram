import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { BarbellBody, layoutBarbell } from "./framework-barbell-plates-safe-risky-ends.jsx";

export const id = "framework-barbell-plates-safe-risky-ends";

// The smallest plate's amount is at least 1 / minShareDivisor of the largest, so its face stays a plate around the bar.
const LIMITS = Object.freeze({ parts: { min: 1, max: 5 }, name: 24, label: 24, middleLabel: 32, prefix: 3, suffix: 12, minShareDivisor: 36 });
const SIDES = Object.freeze(["left", "right"]);

export const systemInstruction = `Show a barbell strategy: a solid barbell whose left end carries the safe or core parts and whose right end the risky or speculative parts, each part a plate whose face area is exactly proportional to its supplied amount, with the middle of the bar deliberately empty. Use for investment portfolios split between very safe and very speculative holdings, product portfolios of core bets and moonshots, time or skills mixes of fundamentals and experiments, or budgets of guaranteed and high-risk spend.
Give left (the safe end) and right (the risky end), each with a name of 1 to ${LIMITS.name} characters for that end in the request's terms and ${LIMITS.parts.min} to ${LIMITS.parts.max} parts listed from the middle of the bar outward, as plates are loaded: each part a label of 1 to ${LIMITS.label} characters and its supplied positive amount as value, every amount no larger than the one before it on the same end. All amounts share one unit; the smallest is at least 1/${LIMITS.minShareDivisor} of the largest. Optional prefix of 1 to ${LIMITS.prefix} characters is the supplied currency symbol or code; optional suffix of 1 to ${LIMITS.suffix} characters is the supplied unit or magnitude. Give a middleLabel of 1 to ${LIMITS.middleLabel} characters captioning the empty middle, such as Nothing in the middle. End totals and shares are calculated by the drawing; never invent, round or supply amounts the request does not give.
${presentationInstruction("that names the strategy")}`;

const partProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0 },
};

const sideProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  parts: {
    type: "array", minItems: LIMITS.parts.min, maxItems: LIMITS.parts.max,
    items: { type: "object", additionalProperties: false, properties: partProperties, required: ["label", "value"] },
  },
};

const sideSchema = { type: "object", additionalProperties: false, properties: sideProperties, required: ["name", "parts"] };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    middleLabel: { type: "string", minLength: 1, maxLength: LIMITS.middleLabel },
    left: sideSchema,
    right: sideSchema,
  },
  required: ["middleLabel", "left", "right"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validPart(part, path) {
  requireObject(part, path);
  requireKnownFields(part, path, partProperties);
  const value = requiredNumber(part.value, `${path}.value`, { min: Number.MIN_VALUE });
  return { label: requiredText(part.label, `${path}.label`, { max: LIMITS.label }), value };
}

function validSide(side, path) {
  requireObject(side, path);
  requireKnownFields(side, path, sideProperties);
  const parts = requireList(side.parts, `${path}.parts`, { ...LIMITS.parts, noun: "parts" }).map((part, index) => validPart(part, `${path}.parts[${index}]`));
  parts.slice(1).forEach((part, index) => {
    if (part.value > parts[index].value) throw new TypeError(`${path}.parts[${index + 1}].value must not exceed the part before it, since plates are listed from the middle outward`);
  });
  return { name: requiredText(side.name, `${path}.name`, { max: LIMITS.name }), parts };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const [left, right] = SIDES.map((side) => validSide(value[side], side));
  requireDistinctText([left.name, right.name], "end names");
  const parts = [...left.parts, ...right.parts];
  requireDistinctText(parts.map((part) => part.label), "part labels");
  const largest = Math.max(...parts.map((part) => part.value));
  parts.forEach((part) => {
    if (part.value * LIMITS.minShareDivisor < largest) throw new TypeError(`Part "${part.label}" must be at least 1/${LIMITS.minShareDivisor} of the largest amount`);
  });
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix }), suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }),
    middleLabel: requiredText(value.middleLabel, "middleLabel", { max: LIMITS.middleLabel }),
    left, right,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBarbell(parameters, measureText, options, localize);
  return { body: React.createElement(BarbellBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
