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
  sumAmounts,
} from "svgdiagram-ai/kit";
import {
  WaffleBlocksBody,
  layoutWaffleBlocks,
} from "./chart-isometric-waffle-hundred-unit-blocks-part-shares.jsx";

export const id = "chart-isometric-waffle-hundred-unit-blocks-part-shares";

const segmentProperties = {
  label: { type: "string", minLength: 1, maxLength: 20 },
  count: { type: "integer", minimum: 0, maximum: 100 },
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    segments: {
      type: "array",
      minItems: 2,
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        properties: segmentProperties,
        required: ["label", "count"],
      },
    },
  },
  required: ["segments"],
};

export const systemInstruction = `Show one complete mutually exclusive composition of exactly one hundred supplied percentage points as a ten-by-ten field of equal shallow solid blocks. Suitable for single-choice survey responses, whole-percentage budget allocations or sales mix. Give two or three segments in source order, each with a distinct label of 1–20 characters and an integer count from zero to 100 holding that part's supplied whole percentage. Counts must total exactly 100. Each block is exactly one percentage point; fill ten blocks per row in source part order, from the back row toward the front, left to right within each row. Keep every roof visible and preserve zero parts in the key. Geometry carries no separate quantity or inferred sample size. Never round fractional shares to manufacture a hundred, count overlapping categories as a complete whole, or invent percentages, counts, dates or quantities. ${presentationInstruction("that names the complete composition")}`;

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish,
  accent: { type: "color", label: "Category ramp", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const segments = requireList(value.segments, "segments", { min: 2, max: 3, noun: "parts" })
    .map((segment, index) => {
      const field = `segments[${index}]`;
      requireKnownFields(segment, field, segmentProperties);
      return {
        label: requiredText(segment.label, `${field}.label`, { max: 20 }),
        count: requiredNumber(segment.count, `${field}.count`, { min: 0, max: 100, integer: true }),
      };
    });
  requireDistinctText(segments.map(segment => segment.label), "segments[].label");
  if (sumAmounts(segments.map(segment => segment.count)) !== 100) {
    throw new TypeError("Segment counts must total exactly 100 supplied percentage points");
  }
  return { ...presentationText(value), segments };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutWaffleBlocks(parameters, measureText, options, localize);
  return {
    body: React.createElement(WaffleBlocksBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
