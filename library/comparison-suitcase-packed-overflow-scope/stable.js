import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { SuitcaseBody, layoutSuitcase } from "./comparison-suitcase-packed-overflow-scope.jsx";

export const id = "comparison-suitcase-packed-overflow-scope";

const LIMITS = Object.freeze({ commitments: { min: 3, max: 8 }, packed: 6, left: 4, label: 24, heading: 20, unit: 12 });

export const systemInstruction = `Show scope that will not all fit into a fixed capacity as an open suitcase: the case's interior length is the capacity, each work item is a block whose length is its effort on the same scale, packed in priority order until the next item no longer fits, and that item and every later one stand stacked outside the case. The diagram derives the room left in the case, the effort left out and how far the whole scope exceeds the capacity. Use it for features against a release's engineering days, projects against a year's budget, campaign tasks against a quarter's hours or course topics against the weeks of a term.
Give commitments, ${LIMITS.commitments.min} to ${LIMITS.commitments.max} work items in priority order, highest first, each with a distinct label (1 to ${LIMITS.label} characters) and value, its supplied effort as a number above zero. Give capacity, the supplied amount available, above zero, on the same basis as every value; no single value exceeds it. Packing stops at the first item that does not fit in the room left, so the first item must fit, between 1 and ${LIMITS.packed} items fit, 1 to ${LIMITS.left} are left out, and the total exceeds capacity. Give unit (up to ${LIMITS.unit} characters, such as days or points) only when the request states it. Give capacityLabel, remainingLabel, missedLabel and excessLabel (1 to ${LIMITS.heading} characters each) naming the capacity, the room left in it, the items left out and the amount the scope exceeds capacity by, in the request's terms, such as Capacity, Room left, Won't fit and Over capacity. Never invent efforts or capacity: every number comes from the request.
${presentationInstruction("that names the scope and the capacity it must fit")}`;

const headingSchema = (description) => ({ type: "string", minLength: 1, maxLength: LIMITS.heading, description });
const commitmentProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Work item name." },
  value: { type: "number", exclusiveMinimum: 0, description: "Supplied effort on the capacity's basis." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    commitments: {
      type: "array", minItems: LIMITS.commitments.min, maxItems: LIMITS.commitments.max, description: "Work items in priority order, highest first.",
      items: { type: "object", additionalProperties: false, properties: commitmentProperties, required: ["label", "value"] },
    },
    capacity: { type: "number", exclusiveMinimum: 0, description: "Supplied amount available, on the same basis as every value." },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Unit of the efforts and the capacity." },
    capacityLabel: headingSchema("Heading naming the capacity."),
    remainingLabel: headingSchema("Heading naming the derived room left in the capacity."),
    missedLabel: headingSchema("Heading naming the items left out."),
    excessLabel: headingSchema("Heading naming the derived amount the scope exceeds capacity by."),
  },
  required: ["commitments", "capacity", "capacityLabel", "remainingLabel", "missedLabel", "excessLabel"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

// The items that fit, in priority order, until the first that does not fit in the room left.
export function packedCount(commitments, capacity) {
  let packed = 0;
  while (packed < commitments.length && sumAmounts(commitments.slice(0, packed + 1).map((item) => item.value)) <= capacity) packed += 1;
  return packed;
}

export function validate(value) {
  requireKnownFields(requireObject(value, "parameters"), "parameters", responseSchema.properties);
  const commitments = requireList(value.commitments, "commitments", { ...LIMITS.commitments, noun: "commitments" }).map((item, index) => {
    const field = `commitments[${index}]`;
    requireKnownFields(requireObject(item, field), field, commitmentProperties);
    const effort = requiredNumber(item.value, `${field}.value`, { min: 0 });
    if (!(effort > 0)) throw new TypeError(`${field}.value must be above zero`);
    return { label: requiredText(item.label, `${field}.label`, { max: LIMITS.label }), value: effort };
  });
  requireDistinctText(commitments.map((item) => item.label), "commitment labels");
  const capacity = requiredNumber(value.capacity, "capacity", { min: 0 });
  if (!(capacity > 0)) throw new TypeError("capacity must be above zero");
  commitments.forEach((item, index) => {
    if (item.value > capacity) throw new TypeError(`commitments[${index}].value ${item.value} exceeds the capacity ${capacity}; no single item may be larger than the case`);
  });
  const packed = packedCount(commitments, capacity), left = commitments.length - packed;
  if (packed > LIMITS.packed) throw new TypeError(`${packed} items fit in the capacity; at most ${LIMITS.packed} may fit`);
  if (left < 1) throw new TypeError("Every item fits in the capacity; give scope whose total exceeds it");
  if (left > LIMITS.left) throw new TypeError(`${left} items are left out; at most ${LIMITS.left} may be`);
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  const headings = Object.fromEntries(["capacityLabel", "remainingLabel", "missedLabel", "excessLabel"].map((key) => [key, requiredText(value[key], key, { max: LIMITS.heading })]));
  requireDistinctText(Object.values(headings), "headings");
  return { ...presentationText(value), commitments, capacity, ...(unit !== undefined && { unit }), ...headings };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSuitcase({ ...parameters, packed: packedCount(parameters.commitments, parameters.capacity) }, measureText, options, localize);
  return { body: React.createElement(SuitcaseBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
