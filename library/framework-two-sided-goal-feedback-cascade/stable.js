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
import { Body, layout } from "./framework-two-sided-goal-feedback-cascade.jsx";
export const id = "framework-two-sided-goal-feedback-cascade";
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
const rowProperties = { title: text(24), before: text(40), after: text(40) };
const properties = {
  beforeLabel: text(24),
  afterLabel: text(24),
  rows: list(object(rowProperties), 3, 5),
  relation: text(80),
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
export const systemInstruction = `Show descending direction and ascending evidence across three to five explicitly supplied hierarchy levels. Give beforeLabel and afterLabel up to 24 naming the descending and ascending channels. Rows are in highest-to-lowest supplied hierarchy order, each title up to 24 naming its level, before up to 40 naming its outgoing direction and after up to 40 naming evidence returned at that level. Give relation up to 80 explaining the communication model. Keep each pair attached to its exact level; arrows show channel direction, not reporting authority or guaranteed alignment. Never invent dates, amounts, evidence, commitments or successful outcomes. Preserve source identities, membership and supplied order. Identify fictional examples in subtext. ${presentationInstruction("that names the relationship")}`;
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
  requireList(value.rows, "rows", { min: 3, max: 5, noun: "hierarchy levels" });
  const rows = value.rows.map((r, i) => record(r, `rows[${i}]`, rowProperties));
  return {
    ...presentationText(value),
    rows,
    beforeLabel: requiredText(value.beforeLabel, "beforeLabel", { max: 24 }),
    afterLabel: requiredText(value.afterLabel, "afterLabel", { max: 24 }),
    relation: requiredText(value.relation, "relation", { max: 80 }),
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
