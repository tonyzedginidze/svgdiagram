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
import { Body, layout } from "./process-paired-v-descending-return-bands.jsx";
export const id = "process-paired-v-descending-return-bands";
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
const rowProperties = { label: text(24), before: text(36), after: text(36) };
const subjectProperties = { title: text(32), description: text(64) };
const properties = {
  beforeLabel: text(24),
  afterLabel: text(24),
  rows: list(object(rowProperties), 2, 4),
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
    ["cardShape", "finish", "typography"].map((key) => [
      key,
      DESIGN_STYLE_OPTIONS[key],
    ]),
  ),
  accent: { type: "color", label: "Accent", optional: true },
};
export const systemInstruction = `Show two to four supplied counterpart stage pairs descending towards a shared implementation then returning upwards. Give beforeLabel and afterLabel up to 24 naming the two sides; rows in outer-to-inner order each have label up to 24 naming the correspondence and before/after stage text up to 36. Give subject with title up to 32 and description up to 64 naming the shared implementation. Correspondence does not establish successful validation. Never invent dates, amounts, evidence, commitments or successful outcomes. Preserve source identities, membership and supplied order. Identify fictional examples in subtext. ${presentationInstruction("that names the relationship")}`;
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
  requireList(value.rows, "rows", { min: 2, max: 4, noun: "paired stages" });
  const rows = value.rows.map((r, i) => record(r, `rows[${i}]`, rowProperties));
  return {
    ...presentationText(value),
    rows,
    beforeLabel: requiredText(value.beforeLabel, "beforeLabel", { max: 24 }),
    afterLabel: requiredText(value.afterLabel, "afterLabel", { max: 24 }),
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
