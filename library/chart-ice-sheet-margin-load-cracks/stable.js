import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { IceSheetBody, layoutIceSheet } from "./chart-ice-sheet-margin-load-cracks.jsx";

export const id = "chart-ice-sheet-margin-load-cracks";

const LIMITS = Object.freeze({ buffers: { min: 3, max: 7 }, label: 24, unit: 12, roleLabel: 28, amount: 1e9 });

export const systemInstruction = `Show ${LIMITS.buffers.min} to ${LIMITS.buffers.max} safety buffers as segments of one frozen sheet of ice over water, seen in cross-section: each segment's ice is exactly as thick as its margin, and on it stands a load exactly as tall as the exposure pressing on it, on the same scale. Where the exposure is larger than the margin, the ice under the load cracks and the load sinks into the break. Use for headroom against pressure: debt covenant headroom against a downside case, capacity headroom against peak demand, compliance buffers against expected findings, budget contingency against known risks, inventory cover against demand spikes.
Give the buffers in the order to show them from left to right, each with a label of 1 to ${LIMITS.label} characters naming the buffer, a margin (the headroom available, greater than 0) and an exposure (the pressure or demand against it, greater than 0), both at most ${LIMITS.amount} and in one common unit, so they compare directly. Take every margin and exposure from the request; never invent or estimate them. Whether a buffer cracks is derived from its numbers, never supplied.
unit (optional, 1 to ${LIMITS.unit} characters) is that common unit, such as $M, MW or days. marginLabel (1 to ${LIMITS.roleLabel} characters) names what the margins measure, such as EBITDA headroom; exposureLabel (1 to ${LIMITS.roleLabel} characters) names what the exposures measure, such as Downside EBITDA hit.
${presentationInstruction("that names what the buffers protect")}`;

const bufferProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  margin: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.amount, description: "Headroom available, drawn as the ice's thickness." },
  exposure: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.amount, description: "Pressure against the headroom, drawn as the load's height on the same scale." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    buffers: {
      type: "array", minItems: LIMITS.buffers.min, maxItems: LIMITS.buffers.max, description: "Buffers from left to right, each a segment of the ice sheet.",
      items: { type: "object", additionalProperties: false, properties: bufferProperties, required: ["label", "margin", "exposure"] },
    },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    marginLabel: { type: "string", minLength: 1, maxLength: LIMITS.roleLabel },
    exposureLabel: { type: "string", minLength: 1, maxLength: LIMITS.roleLabel },
  },
  required: ["buffers", "marginLabel", "exposureLabel"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function positiveAmount(value, path) {
  const amount = requiredNumber(value, path, { min: 0, max: LIMITS.amount });
  if (amount === 0) throw new TypeError(`${path} must be greater than 0`);
  return amount;
}

function validBuffer(buffer, index) {
  const path = `buffers[${index}]`;
  requireObject(buffer, path);
  requireKnownFields(buffer, path, bufferProperties);
  return {
    label: requiredText(buffer.label, `${path}.label`, { max: LIMITS.label }),
    margin: positiveAmount(buffer.margin, `${path}.margin`),
    exposure: positiveAmount(buffer.exposure, `${path}.exposure`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const buffers = requireList(value.buffers, "buffers", { ...LIMITS.buffers, noun: "buffers" }).map(validBuffer);
  requireDistinctText(buffers.map((buffer) => buffer.label), "buffer labels");
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  return {
    ...presentationText(value), buffers, ...(unit === undefined ? {} : { unit }),
    marginLabel: requiredText(value.marginLabel, "marginLabel", { max: LIMITS.roleLabel }),
    exposureLabel: requiredText(value.exposureLabel, "exposureLabel", { max: LIMITS.roleLabel }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutIceSheet(parameters, measureText, options, localize);
  return { body: React.createElement(IceSheetBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
