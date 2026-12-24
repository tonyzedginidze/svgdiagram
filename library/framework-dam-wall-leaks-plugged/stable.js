import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { DamLeaksBody, jetWidths, layoutDamLeaks, minimumJetWidth } from "./framework-dam-wall-leaks-plugged.jsx";

export const id = "framework-dam-wall-leaks-plugged";

const LIMITS = Object.freeze({ segments: { min: 3, max: 8 }, label: 22, prefix: 3, suffix: 12 });

export const systemInstruction = `Show where something valuable escapes and which losses are already stopped, as a concrete dam holding back a reservoir: each loss is a crack in the dam's face, an open one shooting a water jet as wide as its loss and a plugged one covered by a patch as wide as the loss it stopped. It suits revenue leakage by cause, churn reasons being fixed, budget waste found in an audit, energy or water losses, or security exposures closed and still open. Give optional prefix (1–${LIMITS.prefix} characters, the common currency marker) and optional suffix (1–${LIMITS.suffix} characters, the common unit or magnitude) only when the request states them. Give ${LIMITS.segments.min} to ${LIMITS.segments.max} segments, the losses, in the request's order, each with a distinct label of 1–${LIMITS.label} characters, a value above zero in the common unit, and plugged: true when the request says that loss has been stopped or fixed, false when it still flows. The smallest value must be large enough beside the largest to draw a visible jet. The diagram derives the totals still leaking and plugged and every share, so never add them yourself. Never invent amounts or which losses are plugged: every number and status comes from the request. ${presentationInstruction("that names what is leaking and how much is still lost")}`;

const segmentProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0 },
  plugged: { type: "boolean" },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    segments: {
      type: "array",
      minItems: LIMITS.segments.min,
      maxItems: LIMITS.segments.max,
      items: { type: "object", additionalProperties: false, properties: segmentProperties, required: ["label", "value", "plugged"] },
    },
  },
  required: ["segments"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validSegment(segment, index) {
  const field = `segments[${index}]`;
  requireObject(segment, field);
  requireKnownFields(segment, field, segmentProperties);
  const value = requiredNumber(segment.value, `${field}.value`);
  if (value <= 0) throw new TypeError(`${field}.value must be a finite number above zero`);
  if (typeof segment.plugged !== "boolean") throw new TypeError(`${field}.plugged must be true or false`);
  return { label: requiredText(segment.label, `${field}.label`, { max: LIMITS.label }), value, plugged: segment.plugged };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const segments = requireList(value.segments, "segments", { ...LIMITS.segments, noun: "losses" }).map(validSegment);
  requireDistinctText(segments.map((segment) => segment.label), "Segment labels");
  const tooSmall = jetWidths(segments).findIndex((width) => width < minimumJetWidth);
  if (tooSmall >= 0) throw new TypeError(`segments[${tooSmall}].value is too small beside the largest loss to draw a visible jet`);
  const fields = {};
  for (const key of ["prefix", "suffix"]) {
    const text = optionalText(value[key], key, { max: LIMITS[key] });
    if (text !== undefined) fields[key] = text;
  }
  return { ...presentationText(value), ...fields, segments };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDamLeaks(parameters, measureText, options, localize);
  return { body: React.createElement(DamLeaksBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
