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
} from "./framework-inset-center-four-perspective-fields.jsx";
export const id = "framework-inset-center-four-perspective-fields";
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
const groupProperties = { title: text(24), description: text(64) };
const subjectProperties = { title: text(28), description: text(64) };
const properties = {
  groups: list(object(groupProperties), 4, 4),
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
    [
      "cardShape",
      "cardFill",
      "borderWeight",
      "finish",
      "typography",
      "palette",
    ].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]),
  ),
};
export const systemInstruction = `Show four supplied perspectives as the top, right, bottom and left sides of one inset frame, in that order. Each group has title up to 24 and description up to 64. Give subject with title up to 28 and description up to 64 naming the common question. Keep perspective identities and distinct descriptions; surrounding a question does not establish consensus, relative strength or set overlap. Never invent dates, amounts, evidence, commitments or successful outcomes. Preserve source identities, membership and supplied order. Identify fictional examples in subtext. ${presentationInstruction("that names the relationship")}`;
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
  requireList(value.groups, "groups", {
    min: 4,
    max: 4,
    noun: "perspective fields",
  });
  const groups = value.groups.map((r, i) =>
    record(r, `groups[${i}]`, groupProperties),
  );
  return {
    ...presentationText(value),
    groups,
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
