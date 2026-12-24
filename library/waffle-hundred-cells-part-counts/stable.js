import React from "react";
import {
  englishLabels,
  PLOT_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  requiredText,
  requiredNumber,
  requireObject,
  requireList,
  requireDistinctText,
  presentationText,
  presentationInstruction,
  sumAmounts,
  optionalUnit,
} from "svgdiagram-ai/kit";
import {
  WaffleBody,
  layoutWaffle,
} from "./waffle-hundred-cells-part-counts.jsx";
export const id = "waffle-hundred-cells-part-counts";
export const systemInstruction = `Show one complete composition of exactly one hundred units as a ten-by-ten cell grid. Give segments with distinct label of 1–28 and an integer count from zero to one hundred. Counts must total exactly one hundred. Each cell is one unit and counts are also percentages. Preserve exact counts and order, including zero parts; never round arbitrary percentages to manufacture a hundred-unit total. Fill cells left to right and top to bottom. Optional unit is 1–12 characters and names the common quantity. Supply two to eight segments. ${presentationInstruction("that names the whole")}`;
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: 12 },
    segments: {
      type: "array",
      minItems: 2,
      maxItems: 8,
      items: {
        type: "object",
        properties: {
          label: { type: "string", minLength: 1, maxLength: 28 },
          count: { type: "integer", minimum: 0, maximum: 100 },
        },
        required: ["label", "count"],
      },
    },
  },
  required: ["segments"],
};
export const options = {
  ...PLOT_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(v) {
  requireObject(v, "parameters");
  requireList(v.segments, "segments", { min: 2, max: 8, noun: "parts" });
  const segments = v.segments.map((s, i) => {
    requireObject(s, `segments[${i}]`);
    const count = requiredNumber(s.count, `segments[${i}].count`, {
      min: 0,
      max: 100,
      integer: true,
    });
    return {
      label: requiredText(s.label, `segments[${i}].label`, { max: 28 }),
      count,
    };
  });
  requireDistinctText(
    segments.map((s) => s.label),
    "segments[].label",
  );
  const total = sumAmounts(segments.map((s) => s.count));
  if (total !== 100)
    throw new TypeError("segment counts must total exactly 100");
  const unit = optionalUnit(v.unit, "unit", { max: 12 });
  return {
    ...presentationText(v),
    ...(unit !== undefined && { unit }),
    segments,
  };
}
export function render({ title, subtext, ...v }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutWaffle(v, measureText, options, localize);
  return {
    body: React.createElement(WaffleBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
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
