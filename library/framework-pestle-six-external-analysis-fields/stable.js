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
} from "./framework-pestle-six-external-analysis-fields.jsx";
export const id = "framework-pestle-six-external-analysis-fields";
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
const kinds = [
  "political",
  "economic",
  "social",
  "technological",
  "legal",
  "environmental",
];
const groupProperties = {
  kind: { type: "string", enum: kinds },
  title: text(24),
  points: list(text(64), 0, 2),
};
const subjectProperties = { title: text(28), description: text(64) };
const properties = {
  groups: list(object(groupProperties), 6, 6),
  subject: object(subjectProperties),
  unknownLabel: text(28),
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
export const systemInstruction = `Show PESTLE external analysis around one shared subject. Supply exactly six groups, each once, with kind political, economic, social, technological, legal or environmental. Give each a translated title up to 24 and zero to two external finding points up to 64 each. Empty points mean that domain is unspecified; give unknownLabel up to 28 for that state. Subject has title up to 28 and description up to 64. Fixed clockwise placement follows PESTLE role identity regardless of input array order. Keep political, economic, social, technological, legal and environmental findings in their supplied domains. Do not infer internal strengths, causal certainty, comparative importance or recommended actions from the frame. Never invent dates, amounts, evidence, commitments or successful outcomes. Preserve source identities, membership and supplied order. Identify fictional examples in subtext. ${presentationInstruction("that names the relationship")}`;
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
  requireList(value.groups, "groups", {
    min: 6,
    max: 6,
    noun: "PESTLE domains",
  });
  const groups = value.groups.map((g, i) => {
    const f = `groups[${i}]`;
    requireKnownFields(g, f, groupProperties);
    if (!kinds.includes(g.kind))
      throw new TypeError(`${f}.kind must name a PESTLE domain`);
    requireList(g.points, `${f}.points`, {
      min: 0,
      max: 2,
      noun: "external findings",
    });
    return {
      kind: g.kind,
      title: requiredText(g.title, `${f}.title`, { max: 24 }),
      points: g.points.map((s, j) =>
        requiredText(s, `${f}.points[${j}]`, { max: 64 }),
      ),
    };
  });
  if (new Set(groups.map((g) => g.kind)).size !== 6)
    throw new TypeError("Every PESTLE domain must appear exactly once");
  return {
    ...presentationText(value),
    groups,
    subject: record(value.subject, "subject", subjectProperties),
    unknownLabel: requiredText(value.unknownLabel, "unknownLabel", { max: 28 }),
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
