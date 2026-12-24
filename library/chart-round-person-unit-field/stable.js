import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireAllOrNone,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredNumber,
  requiredText,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { PersonFieldBody, layoutPersonField } from "./chart-round-person-unit-field.jsx";

export const id = "chart-round-person-unit-field";

const LIMITS = Object.freeze({ label: 24, description: 80, totalLabel: 40, unit: 16 });
const segmentProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  count: { type: "integer", minimum: 0, maximum: 100 },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    totalLabel: { type: "string", minLength: 1, maxLength: LIMITS.totalLabel },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    segments: {
      type: "array",
      minItems: 2,
      maxItems: 4,
      items: {
        type: "object",
        additionalProperties: false,
        properties: segmentProperties,
        required: ["label", "count"],
      },
    },
  },
  required: ["totalLabel", "segments"],
};

export const systemInstruction = `Show one population of exactly one hundred people as one hundred person figures packed in a round field, with the highlighted share filled from the bottom row upward like a level. Suits customers who renewed, employees trained, respondents who agree, patients recovered or voters who turned out. Give totalLabel of 1–${LIMITS.totalLabel} characters naming what the highlighted parts add up to, shown under the derived headline share. Optional unit of 1–${LIMITS.unit} characters is the plural noun for the people counted, such as customers. Give two to four segments in source order, each with a distinct label of 1–${LIMITS.label} characters, an integer count from 0 to 100 holding how many of every hundred people belong to it (34 means 34 people, 34%), and an optional description of 1–${LIMITS.description} characters: a specific note on that part, given for every segment or for none. Every segment except the last is highlighted and adds to the headline; the last segment is the rest of the population, drawn neutral. Counts must total exactly 100. Never round fractional percentages to manufacture a hundred, and never invent counts or percentages. ${presentationInstruction("that names the population and the share")}`;

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  accent: { type: "color", label: "Highlight", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const segments = requireList(value.segments, "segments", { min: 2, max: 4, noun: "parts" }).map((segment, index) => {
    const field = `segments[${index}]`;
    requireKnownFields(segment, field, segmentProperties);
    const description = optionalText(segment.description, `${field}.description`, { max: LIMITS.description });
    return {
      label: requiredText(segment.label, `${field}.label`, { max: LIMITS.label }),
      count: requiredNumber(segment.count, `${field}.count`, { min: 0, max: 100, integer: true }),
      ...(description !== undefined && { description }),
    };
  });
  requireDistinctText(segments.map(segment => segment.label), "segments[].label");
  requireAllOrNone(segments, "description", "segments[].description must be given for every segment or for none");
  if (sumAmounts(segments.map(segment => segment.count)) !== 100) {
    throw new TypeError("Segment counts must total exactly 100 people");
  }
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  return {
    ...presentationText(value),
    totalLabel: requiredText(value.totalLabel, "totalLabel", { max: LIMITS.totalLabel }),
    ...(unit !== undefined && { unit }),
    segments,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPersonField(parameters, measureText, options, localize);
  return {
    body: React.createElement(PersonFieldBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
