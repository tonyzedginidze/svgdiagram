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
import { Body, layout } from "./framework-lifecycle-arch-phase-bands.jsx";
export const id = "framework-lifecycle-arch-phase-bands";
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
const stageProperties = { title: text(24), label: text(36) };
const properties = {
  stages: list(object(stageProperties), 3, 5),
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
    ["cardShape", "finish", "typography", "palette"].map((key) => [
      key,
      DESIGN_STYLE_OPTIONS[key],
    ]),
  ),
  accent: { type: "color", label: "Accent", optional: true },
};
export const systemInstruction = `Show an illustrative qualitative lifecycle arch that rises, peaks and falls across three to five ordered phases. Each stage has title up to 24 naming its phase and label up to 36 naming the supplied response action. Give relation up to 80 explicitly identifying the schematic profile and non-proportional phase widths. Do not present the arch as observed data, forecast values, equal elapsed time or inevitable decline. Never invent dates, amounts, evidence, commitments or successful outcomes. Preserve source identities, membership and supplied order. Identify fictional examples in subtext. ${presentationInstruction("that names the relationship")}`;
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
  requireList(value.stages, "stages", {
    min: 3,
    max: 5,
    noun: "lifecycle phases",
  });
  const stages = value.stages.map((r, i) =>
    record(r, `stages[${i}]`, stageProperties),
  );
  return {
    ...presentationText(value),
    stages,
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
