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
} from "./process-alternating-strands-crossed-handoffs.jsx";
export const id = "process-alternating-strands-crossed-handoffs";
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
const partyProperties = { id: text(20), title: text(24) };
const stepProperties = { owner: text(20), title: text(36), label: text(32) };
const properties = {
  participants: list(object(partyProperties), 2, 2),
  steps: list(object(stepProperties), 3, 6),
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties },
  required: Object.keys(properties),
};
export const options = {
  ...Object.fromEntries(
    ["typography", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]),
  ),
};
export const systemInstruction = `Show an ordered exchange alternating between exactly two participants. Each participant has a distinct opaque id up to 20 and title up to 24. Give three to six steps in supplied order, each with owner referencing a participant exactly, title up to 36 describing that contribution and label up to 32 naming what is handed to the other party. Consecutive owners alternate. The last handoff remains a proposed contribution to the other party, not invented acceptance. Never invent dates, amounts, evidence, commitments or successful outcomes. Preserve source identities, membership and supplied order. Identify fictional examples in subtext. ${presentationInstruction("that names the relationship")}`;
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
  requireList(value.participants, "participants", {
    min: 2,
    max: 2,
    noun: "participants",
  });
  const participants = value.participants.map((r, i) =>
    record(r, `participants[${i}]`, partyProperties),
  );
  if (participants[0].id === participants[1].id)
    throw new TypeError("Participant ids must differ");
  requireList(value.steps, "steps", { min: 3, max: 6, noun: "contributions" });
  const steps = value.steps.map((r, i) =>
    record(r, `steps[${i}]`, stepProperties),
  );
  steps.forEach((s, i) => {
    if (!participants.some((p) => p.id === s.owner))
      throw new TypeError("Unknown participant owner");
    if (i && steps[i - 1].owner === s.owner)
      throw new TypeError("Consecutive contributions must alternate owners");
  });
  return { ...presentationText(value), participants, steps };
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
