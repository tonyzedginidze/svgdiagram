import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import {
  ConcentricProgressBody,
  layoutConcentricProgress,
} from "./chart-isometric-concentric-progress-arcs-owned-callouts.jsx";

export const id = "chart-isometric-concentric-progress-arcs-owned-callouts";

const rowProperties = {
  title: { type: "string", minLength: 1, maxLength: 20 },
  value: { type: "number", minimum: 0, maximum: 100 },
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    rows: {
      type: "array",
      minItems: 2,
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        properties: rowProperties,
        required: ["title", "value"],
      },
    },
  },
  required: ["rows"],
};

export const systemInstruction = `Show two or three independent supplied goal percentages as concentric shallow arc tracks in source outer-to-inner order. Suitable for launch workstreams, fundraising targets, training completion or sustainability commitments. Every row has a distinct title of 1–20 characters and a finite numeric value from zero to 100 inclusive. Every track uses the same start and 270-degree full sweep, its exact value out of its own 100%; zero has no accent arc and 100 has no neutral remainder. Radius, width and uniform height carry no data. Preserve all values and order, without summing them or inferring aggregate readiness, priority or success. Never invent percentages, targets, dates, amounts or outcomes. ${presentationInstruction("that names the independent goals")}`;

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish,
  accent: { type: "color", label: "Progress", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rows = requireList(value.rows, "rows", { min: 2, max: 3, noun: "independent goals" })
    .map((row, index) => {
      const field = `rows[${index}]`;
      requireKnownFields(row, field, rowProperties);
      return {
        title: requiredText(row.title, `${field}.title`, { max: 20 }),
        value: requiredNumber(row.value, `${field}.value`, { min: 0, max: 100 }),
      };
    });
  requireDistinctText(rows.map(row => row.title), "rows[].title");
  return { ...presentationText(value), rows };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutConcentricProgress(parameters, measureText, options, localize);
  return {
    body: React.createElement(ConcentricProgressBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
