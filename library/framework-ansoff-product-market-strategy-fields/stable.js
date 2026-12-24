import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requiredText,
  optionalText,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import { GROWTH_ROLES } from "./roles.js";
import {
  layoutDiagram,
  DiagramBody,
} from "./framework-ansoff-product-market-strategy-fields.jsx";

export const id = "framework-ansoff-product-market-strategy-fields";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const entryProperties = {
  kind: { type: "string", enum: GROWTH_ROLES.map((role) => role.kind) },
  label: text(30),
  points: { type: "array", minItems: 0, maxItems: 3, items: text(48) },
};
const properties = {
  rowAxis: text(18),
  columnAxis: text(18),
  beforeLabel: text(14),
  afterLabel: text(14),
  unknownLabel: text(24),
  entries: {
    type: "array",
    minItems: 4,
    maxItems: 4,
    items: {
      type: "object",
      additionalProperties: false,
      properties: entryProperties,
      required: ["kind", "points"],
    },
  },
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties },
  required: ["rowAxis", "columnAxis", "beforeLabel", "afterLabel", "entries"],
};
export const systemInstruction =
  "Show Ansoff’s four product/market growth alternatives. rowAxis names Markets and columnAxis names Products in the request language (1–18 characters). beforeLabel means Existing and afterLabel means New (1–14). Supply exactly one entry for each fixed kind: market-penetration (existing market, existing product), product-development (existing market, new product), market-development (new market, existing product), diversification (new market, new product). Each has 0–3 supplied initiative points of 1–48 characters. An empty points array means unspecified, never that no opportunities exist. Optional translated labels of 1–30 characters must appear for all four roles or none. unknownLabel optionally translates Not specified (1–24 characters). Preserve supplied classification and do not infer an initiative’s category, select a winner, invent risk scores or imply completed growth." +
  " " +
  presentationInstruction("that names the business or offer");
export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Strategy field accent", optional: true },
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const entries = requireList(value.entries, "entries", {
    min: 4,
    max: 4,
    noun: "growth alternatives",
  }).map((entry, index) => {
    const field = `entries[${index}]`;
    requireKnownFields(entry, field, entryProperties);
    if (!GROWTH_ROLES.some((role) => role.kind === entry.kind))
      throw new Error(`${field}.kind must name a supported Ansoff role.`);
    const points = requireList(entry.points, `${field}.points`, {
      min: 0,
      max: 3,
      noun: "initiative points",
    }).map((point, pointIndex) =>
      requiredText(point, `${field}.points[${pointIndex}]`, { max: 48 }),
    );
    const label = optionalText(entry.label, `${field}.label`, { max: 30 });
    return {
      kind: entry.kind,
      ...(label === undefined ? {} : { label }),
      points,
    };
  });
  if (new Set(entries.map((entry) => entry.kind)).size !== 4)
    throw new Error(
      "entries must contain each fixed Ansoff role exactly once.",
    );
  const translated = entries.filter((entry) => entry.label !== undefined);
  if (translated.length !== 0 && translated.length !== 4)
    throw new Error(
      "Translated labels must be supplied for all four roles or none.",
    );
  if (translated.length)
    requireDistinctText(
      translated.map((entry) => entry.label),
      "entries.label",
    );
  const beforeLabel = requiredText(value.beforeLabel, "beforeLabel", {
    max: 14,
  });
  const afterLabel = requiredText(value.afterLabel, "afterLabel", { max: 14 });
  requireDistinctText([beforeLabel, afterLabel], "category labels");
  const unknownLabel = optionalText(value.unknownLabel, "unknownLabel", {
    max: 24,
  });
  return {
    ...presentationText(value),
    rowAxis: requiredText(value.rowAxis, "rowAxis", { max: 18 }),
    columnAxis: requiredText(value.columnAxis, "columnAxis", { max: 18 }),
    beforeLabel,
    afterLabel,
    ...(unknownLabel === undefined ? {} : { unknownLabel }),
    entries,
  };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDiagram(parameters, measureText, options, localize);
  return {
    body: React.createElement(DiagramBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}
export default {
  id,
  systemInstruction,
  responseSchema,
  options,
  validate,
  render,
};
