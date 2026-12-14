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
import { Body, layout } from "./process-stage-band-scoped-return-rails.jsx";
export const id = "process-stage-band-scoped-return-rails";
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
const stageProperties = {
  id: text(20),
  title: text(24),
  description: text(64),
};
const edgeProperties = { from: text(20), to: text(20), label: text(48) };
const properties = {
  stages: list(object(stageProperties), 3, 5),
  edges: list(object(edgeProperties), 1, 3),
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
  cardFill: { ...DESIGN_STYLE_OPTIONS.cardFill, default: "tinted" },
};
export const systemInstruction = `Show three to five ordered process stages with one to three explicitly supplied scoped backward returns. Each stage has distinct opaque id up to 20, title up to 24 and description up to 64. Each edge has from and to up to 20 exactly naming stage ids, with to earlier than from, and label up to 48 naming its supplied rework reason. Duplicate endpoint pairs are invalid. Stage adjacency is ordinary forward order; return rails identify only their own intervals. Do not infer conditional answer labels, repeat counts or guaranteed completion. Never invent dates, amounts, evidence, commitments or successful outcomes. Preserve source identities, membership and supplied order. Identify fictional examples in subtext. ${presentationInstruction("that names the relationship")}`;
function record(value, field, properties) {
  requireKnownFields(value, field, properties);
  return Object.fromEntries(
    Object.entries(properties).map(([key, schema]) => [
      key,
      ["id", "group", "from", "to", "owner"].includes(key)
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
    noun: "ordered stages",
  });
  const stages = value.stages.map((r, i) =>
    record(r, `stages[${i}]`, stageProperties),
  );
  if (new Set(stages.map((s) => s.id)).size !== stages.length)
    throw new TypeError("Stage ids must differ");
  requireList(value.edges, "edges", {
    min: 1,
    max: 3,
    noun: "scoped return routes",
  });
  const edges = value.edges.map((r, i) =>
    record(r, `edges[${i}]`, edgeProperties),
  );
  for (const e of edges) {
    const a = stages.findIndex((s) => s.id === e.from),
      b = stages.findIndex((s) => s.id === e.to);
    if (a < 0 || b < 0 || b >= a)
      throw new TypeError(
        "A return must name exact stages and point to an earlier stage",
      );
  }
  if (
    new Set(edges.map((e) => JSON.stringify([e.from, e.to]))).size !==
    edges.length
  )
    throw new TypeError("Return endpoint pairs must differ");
  return { ...presentationText(value), stages, edges };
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
