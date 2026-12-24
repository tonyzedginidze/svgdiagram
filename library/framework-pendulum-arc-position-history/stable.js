import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, matrixAxisSchema, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText, validateMatrixAxis,
} from "svgdiagram-ai/kit";
import { PendulumBody, layoutPendulum } from "./framework-pendulum-arc-position-history.jsx";

export const id = "framework-pendulum-arc-position-history";

const LIMITS = Object.freeze({ entries: { min: 3, max: 8 }, label: 14, description: 36, position: 100 });

export const systemInstruction = `Show how a choice between two poles has swung back and forth over time as a pendulum: each period is a bob on an arc, swung toward one pole by an angle proportional to its position, earlier periods ghosted and the latest solid, with a trail tracing each swing. Use for centralize versus decentralize, office versus remote work, insource versus outsource, build versus buy, growth versus profit, or any policy that has moved between two extremes.
Give an axis with a label of 1 to 24 characters naming what swings, a low pole of 1 to 20 characters (the left end, -100) and a high pole of 1 to 20 characters (the right end, +100), different from each other. Give ${LIMITS.entries.min} to ${LIMITS.entries.max} entries in time order, oldest first, the last being the current period: each a label of 1 to ${LIMITS.label} characters naming the period (a year, quarter or era), an optional description of 1 to ${LIMITS.description} characters saying what that position meant, and a value from -${LIMITS.position} to ${LIMITS.position}: -100 is fully at the low pole, 0 is balanced, +100 is fully at the high pole, so a period leaning two thirds toward the high pole is 67. Take positions only from the request or from clear statements in it; never invent precision the request does not support, and never reorder the periods.
${presentationInstruction("that names what swings")}`;

const entryProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  value: { type: "number", minimum: -LIMITS.position, maximum: LIMITS.position, description: "Position between the poles: -100 low pole, 0 balanced, +100 high pole." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    axis: matrixAxisSchema(),
    entries: {
      type: "array", minItems: LIMITS.entries.min, maxItems: LIMITS.entries.max,
      items: { type: "object", additionalProperties: false, properties: entryProperties, required: ["label", "value"] },
    },
  },
  required: ["axis", "entries"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validEntry(entry, path) {
  requireObject(entry, path);
  requireKnownFields(entry, path, entryProperties);
  const description = optionalText(entry.description, `${path}.description`, { max: LIMITS.description });
  return {
    label: requiredText(entry.label, `${path}.label`, { max: LIMITS.label }),
    ...(description !== undefined && { description }),
    value: requiredNumber(entry.value, `${path}.value`, { min: -LIMITS.position, max: LIMITS.position }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const axis = validateMatrixAxis(value.axis, "axis");
  const entries = requireList(value.entries, "entries", { ...LIMITS.entries, noun: "periods" }).map((entry, index) => validEntry(entry, `entries[${index}]`));
  requireDistinctText(entries.map((entry) => entry.label), "period labels");
  return { ...presentationText(value), axis, entries };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPendulum(parameters, measureText, options, localize);
  return { body: React.createElement(PendulumBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
