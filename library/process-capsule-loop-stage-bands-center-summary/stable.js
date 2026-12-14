import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requiredText,
  requiredExactText,
} from "svgdiagram-ai/kit";
import {
  Body,
  layout,
} from "./process-capsule-loop-stage-bands-center-summary.jsx";
export const id = "process-capsule-loop-stage-bands-center-summary";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const object = (properties) => ({
  type: "object",
  additionalProperties: false,
  properties,
  required: Object.keys(properties),
});
const list = (items, minItems, maxItems) => ({
  type: "array",
  items,
  minItems,
  maxItems,
});
const trackProperties = { id: text(20), title: text(24) };
const stepProperties = { group: text(20), title: text(30) };
const subjectProperties = { title: text(32), description: text(64) };
const properties = {
  tracks: list(object(trackProperties), 2, 2),
  steps: list(object(stepProperties), 4, 8),
  subject: object(subjectProperties),
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties },
  required: Object.keys(properties),
};
export const options = {
  ...Object.fromEntries(
    ["cardShape", "finish", "typography", "palette"].map((key) => [
      key,
      DESIGN_STYLE_OPTIONS[key],
    ]),
  ),
};
export const systemInstruction = `Show one repeated cycle split into exactly two named tracks, first forward then return. Tracks have distinct opaque id up to 20 and title up to 24. Give four to eight steps with exact group reference up to 20 and title up to 30; each track has two to four steps in supplied order. The first track reads left to right, second right to left, then returns to first. Give subject with title up to 32 and description up to 64 naming the shared purpose. Do not imply completed stages. Never invent dates, amounts, evidence, commitments or successful outcomes. Preserve source identities, membership and supplied order. Identify fictional examples in subtext. ${presentationInstruction("that names the relationship")}`;
function record(value, field, properties) {
  requireKnownFields(value, field, properties);
  return Object.fromEntries(
    Object.entries(properties).map(([key, schema]) => [
      key,
      ["id", "group", "from", "to", "owner", "stage"].includes(key)
        ? requiredExactText(value[key], `${field}.${key}`, {
            max: schema.maxLength,
          })
        : requiredText(value[key], `${field}.${key}`, {
            max: schema.maxLength,
          }),
    ]),
  );
}
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.tracks, "tracks", { min: 2, max: 2, noun: "tracks" });
  const tracks = value.tracks.map((r, i) =>
    record(r, `tracks[${i}]`, trackProperties),
  );
  if (tracks[0].id === tracks[1].id)
    throw new TypeError("Track ids must differ");
  requireList(value.steps, "steps", { min: 4, max: 8, noun: "steps" });
  const steps = value.steps.map((r, i) =>
    record(r, `steps[${i}]`, stepProperties),
  );
  for (const g of tracks) {
    const count = steps.filter((s) => s.group === g.id).length;
    if (count < 2 || count > 4)
      throw new TypeError("Each track requires two to four steps");
  }
  if (steps.some((s) => !tracks.some((g) => g.id === s.group)))
    throw new TypeError("Unknown track reference");
  return {
    ...presentationText(value),
    tracks,
    steps,
    subject: record(value.subject, "subject", subjectProperties),
  };
}
export function render(parameters, { measureText, options }) {
  const measured = layout(parameters, measureText, options);
  return {
    body: React.createElement(Body, { layout: measured, parameters, options }),
    width: measured.width,
    height: measured.height,
    text: presentationText(parameters),
  };
}
export default {
  id,
  responseSchema,
  systemInstruction,
  options,
  validate,
  render,
};
