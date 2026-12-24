import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { RaftBody, layoutRaft } from "./chart-raft-floats-hanging-weights.jsx";

export const id = "chart-raft-floats-hanging-weights";

// smallestFloat and smallestCommitment: the least share of the floats' total a pontoon and an iron weight need for their
// labels to fit on them; deepest: the most the commitments may exceed the floats, as a multiple of their total, before the
// sunken raft's waterline leaves the draft staff.
const LIMITS = Object.freeze({
  floats: { min: 2, max: 5 }, commitments: { min: 1, max: 5 }, label: 22, heading: 20, prefix: 3, unit: 12, amountMax: 1e12,
  smallestFloat: 1 / 8, smallestCommitment: 1 / 6, deepest: 1.25,
});

export const systemInstruction = `Show what keeps something afloat against what drags it down as a raft in cross-section: each float is a pontoon under the deck, its length exactly its amount, and each commitment is an iron weight hanging on a chain below, its width exactly its amount on the same scale. The raft sits at the waterline where the commitments' total meets the floats' buoyancy, read on a draft staff from 0% to 100% of the floats' total: the closer the commitments come to the floats, the deeper it sits, and past them the deck goes under. Use for a company's runway sources against its burn, a project's funding against its committed costs, a team's capacity against its commitments, or a household's income sources against fixed obligations.
Give ${LIMITS.floats.min} to ${LIMITS.floats.max} floats in the order to show them from left to right and ${LIMITS.commitments.min} to ${LIMITS.commitments.max} commitments in the same way, each with a label (1 to ${LIMITS.label} characters, distinct across both lists) and value, its supplied amount above zero, all on one basis. Each float must be at least 1/8 and each commitment at least 1/6 of the floats' total, and the commitments' total must not exceed the floats' total by more than a quarter. Take every amount from the request; never invent, estimate or round one. The totals, the room left and any excess are derived.
Give capacityLabel naming the floats' total, totalLabel naming the commitments' total, remainingLabel naming the room left when the commitments stay below the floats and excessLabel naming the amount they exceed them by (1 to ${LIMITS.heading} characters each, all distinct, in the request's terms), such as Runway sources, Committed burn, Headroom and Shortfall. Give prefix (up to ${LIMITS.prefix} characters, such as $) and unit (up to ${LIMITS.unit} characters, such as M or hours) only when the request states them.
${presentationInstruction("that names what is kept afloat and by what")}`;

const amount = { type: "number", exclusiveMinimum: 0, maximum: LIMITS.amountMax };
const entryProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { ...amount, description: "Supplied amount on the shared basis." },
};
const headingSchema = (description) => ({ type: "string", minLength: 1, maxLength: LIMITS.heading, description });
const HEADINGS = ["capacityLabel", "totalLabel", "remainingLabel", "excessLabel"];

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    floats: {
      type: "array", minItems: LIMITS.floats.min, maxItems: LIMITS.floats.max, description: "What holds the subject up, left to right, each a pontoon as long as its amount.",
      items: { type: "object", additionalProperties: false, properties: entryProperties, required: ["label", "value"] },
    },
    commitments: {
      type: "array", minItems: LIMITS.commitments.min, maxItems: LIMITS.commitments.max, description: "What weighs the subject down, left to right, each an iron weight as wide as its amount.",
      items: { type: "object", additionalProperties: false, properties: entryProperties, required: ["label", "value"] },
    },
    capacityLabel: headingSchema("Heading naming the floats' derived total."),
    totalLabel: headingSchema("Heading naming the commitments' derived total."),
    remainingLabel: headingSchema("Heading naming the derived room left when the commitments stay below the floats."),
    excessLabel: headingSchema("Heading naming the derived amount the commitments exceed the floats by."),
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix, description: "Currency or marker before every amount." },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Unit after every amount." },
  },
  required: ["floats", "commitments", ...HEADINGS],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validEntries(list, field) {
  return requireList(list, field, { ...LIMITS[field], noun: field }).map((entry, index) => {
    const path = `${field}[${index}]`;
    requireObject(entry, path);
    requireKnownFields(entry, path, entryProperties);
    const value = requiredNumber(entry.value, `${path}.value`, { min: 0, max: LIMITS.amountMax });
    if (value === 0) throw new TypeError(`${path}.value must be greater than 0`);
    return { label: requiredText(entry.label, `${path}.label`, { max: LIMITS.label }), value };
  });
}

function suppliedUnit(value, field) {
  const text = optionalUnit(value[field], field, { max: LIMITS[field] });
  return text === undefined ? {} : { [field]: text };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const floats = validEntries(value.floats, "floats");
  const commitments = validEntries(value.commitments, "commitments");
  requireDistinctText([...floats, ...commitments].map((entry) => entry.label), "float and commitment labels");
  const headings = HEADINGS.map((field) => requiredText(value[field], field, { max: LIMITS.heading }));
  requireDistinctText(headings, HEADINGS.join(", "));
  const capacity = sumAmounts(floats.map((entry) => entry.value));
  floats.forEach((entry, index) => {
    if (entry.value < capacity * LIMITS.smallestFloat) throw new TypeError(`floats[${index}].value must be at least 1/8 of ${capacity}, the floats' total, for its pontoon to hold its label`);
  });
  commitments.forEach((entry, index) => {
    if (entry.value < capacity * LIMITS.smallestCommitment) throw new TypeError(`commitments[${index}].value must be at least 1/6 of ${capacity}, the floats' total, for its weight to hold its label`);
  });
  const total = sumAmounts(commitments.map((entry) => entry.value));
  if (total > capacity * LIMITS.deepest) throw new TypeError(`The commitments' total ${total} exceeds the floats' total ${capacity} by more than a quarter, past the draft staff`);
  return {
    ...presentationText(value),
    floats,
    commitments,
    ...Object.fromEntries(HEADINGS.map((field, index) => [field, headings[index]])),
    ...suppliedUnit(value, "prefix"),
    ...suppliedUnit(value, "unit"),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRaft(parameters, measureText, options, localize);
  return { body: React.createElement(RaftBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
