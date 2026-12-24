import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { SUPPORT_STATUSES, SuspendedSlabBody, layoutSuspendedSlab } from "./framework-suspended-slab-thread-dependency.jsx";

export const id = "framework-suspended-slab-thread-dependency";

const LIMITS = Object.freeze({ supports: { min: 3, max: 8 }, label: 24, subject: 32, valueLabel: 24, prefix: 3, suffix: 12, valueMax: 1e12 });

export const systemInstruction = `Show one subject as a heavy solid slab hanging from a beam by ${LIMITS.supports.min} to ${LIMITS.supports.max} threads, one per support it depends on. Each thread is as wide as its support's share of the total amount; lost supports are drawn as snapped threads with frayed ends, supports at risk with loose strands, and the slab tilts schematically toward the side the lost threads leave weaker. The largest remaining support is marked as the concentration risk. Use for dependency and concentration: revenue by customer, spend by single-source supplier, deals by key salesperson, traffic by channel, funding by donor.
subject.title (1 to ${LIMITS.subject} characters) names what hangs from the supports. Give the supports in the request's order, each with a label of 1 to ${LIMITS.label} characters naming it, a value (its amount, greater than 0, taken from the request; never invent or estimate one) and a status: "held" for a support still in place, "at risk" for one still in place but in doubt, "lost" for one already gone. At least one support must not be lost. valueLabel (1 to ${LIMITS.valueLabel} characters) names what the values measure, such as Annual revenue. Optional prefix (up to ${LIMITS.prefix} characters, such as $) and suffix (up to ${LIMITS.suffix} characters, such as M or orders) go before and after every value.
${presentationInstruction("that names the subject and what it depends on")}`;

const supportProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.valueMax },
  status: { type: "string", enum: SUPPORT_STATUSES },
};
const subjectProperties = { title: { type: "string", minLength: 1, maxLength: LIMITS.subject } };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    subject: { type: "object", additionalProperties: false, properties: subjectProperties, required: ["title"] },
    supports: {
      type: "array", minItems: LIMITS.supports.min, maxItems: LIMITS.supports.max,
      items: { type: "object", additionalProperties: false, properties: supportProperties, required: ["label", "value", "status"] },
    },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
  },
  required: ["subject", "supports", "valueLabel"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validSupport(support, index) {
  const path = `supports[${index}]`;
  requireObject(support, path);
  requireKnownFields(support, path, supportProperties);
  const value = requiredNumber(support.value, `${path}.value`, { min: 0, max: LIMITS.valueMax });
  if (value === 0) throw new TypeError(`${path}.value must be greater than 0: a thread needs width`);
  return { label: requiredText(support.label, `${path}.label`, { max: LIMITS.label }), value, status: requireChoice(support.status, `${path}.status`, SUPPORT_STATUSES) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.subject, "subject");
  requireKnownFields(value.subject, "subject", subjectProperties);
  const supports = requireList(value.supports, "supports", { ...LIMITS.supports, noun: "supports" }).map(validSupport);
  requireDistinctText(supports.map((support) => support.label), "support labels");
  if (supports.every((support) => support.status === "lost")) throw new TypeError("At least one support must not be lost: the slab needs a thread to hang from");
  if (!Number.isFinite(sumAmounts(supports.map((support) => support.value)))) throw new TypeError("The supports' values must add up to a finite total");
  const prefix = optionalText(value.prefix, "prefix", { max: LIMITS.prefix }), suffix = optionalText(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    subject: { title: requiredText(value.subject.title, "subject.title", { max: LIMITS.subject }) },
    supports,
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    ...(prefix === undefined ? {} : { prefix }),
    ...(suffix === undefined ? {} : { suffix }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSuspendedSlab(parameters, measureText, options, localize);
  return { body: React.createElement(SuspendedSlabBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
