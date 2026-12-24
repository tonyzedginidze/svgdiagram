import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireObject,
  requiredText,
  requireList,
  requireDistinctText,
  PLOT_STYLE_OPTIONS,
  requiredNumber,
  optionalUnit,
} from "svgdiagram-ai/kit";
import {
  layoutParallelCoordinates,
  ParallelCoordinatesBody,
} from "./parallel-coordinates-independent-axis-profiles.jsx";
export const id = "parallel-coordinates-independent-axis-profiles";
export const systemInstruction = `Show one to three supplied profiles over three to six distinct ordered numeric dimensions. Each axis has label of 1–24, optional supplied unit of 1–12, and finite start/end bounds with start less than end. Each series has distinct name of 1–28 and exactly one finite value per axis, within that axis bounds. Preserve values, units, scale bounds and dimension order. Every axis is independently scaled and increasing upward. Different units are valid here but line shape is not a total score. Do not normalize the supplied values, invent bounds or infer an overall winner. Never invent source numbers, dates, assignments or relationships. ${presentationInstruction("that names the supplied subject")}`;
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    axes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: {
            type: "string",
            minLength: 1,
            maxLength: 24,
          },
          unit: {
            type: "string",
            minLength: 1,
            maxLength: 12,
          },
          start: {
            type: "number",
          },
          end: {
            type: "number",
          },
        },
        required: ["label", "start", "end"],
      },
      minItems: 3,
      maxItems: 6,
    },
    series: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: {
            type: "string",
            minLength: 1,
            maxLength: 28,
          },
          values: {
            type: "array",
            items: {
              type: "number",
            },
            minItems: 3,
            maxItems: 6,
          },
        },
        required: ["name", "values"],
      },
      minItems: 1,
      maxItems: 3,
    },
  },
  required: ["axes", "series"],
};
export const options = {
  ...PLOT_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(v) {
  requireObject(v, "parameters");
  requireList(v.axes, "axes", { min: 3, max: 6, noun: "dimensions" });
  const axes = v.axes.map((a, i) => {
    requireObject(a, `axes[${i}]`);
    const start = requiredNumber(a.start, `axes[${i}].start`),
      end = requiredNumber(a.end, `axes[${i}].end`);
    if (start >= end)
      throw new TypeError("Each axis start must be less than its end");
    const unit = optionalUnit(a.unit, `axes[${i}].unit`, { max: 12 });
    return {
      label: requiredText(a.label, `axes[${i}].label`, { max: 24 }),
      ...(unit !== undefined && { unit }),
      start,
      end,
    };
  });
  requireDistinctText(
    axes.map((a) => a.label),
    "axes[].label",
  );
  requireList(v.series, "series", { min: 1, max: 3, noun: "profiles" });
  const series = v.series.map((s, i) => {
    requireObject(s, `series[${i}]`);
    requireList(s.values, `series[${i}].values`, {
      min: axes.length,
      max: axes.length,
      noun: "values",
    });
    return {
      name: requiredText(s.name, `series[${i}].name`, { max: 28 }),
      values: s.values.map((x, j) =>
        requiredNumber(x, `series[${i}].values[${j}]`, {
          min: axes[j].start,
          max: axes[j].end,
        }),
      ),
    };
  });
  requireDistinctText(
    series.map((s) => s.name),
    "series[].name",
  );
  return { ...presentationText(v), axes, series };
}
export function render({ title, subtext, ...v }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutParallelCoordinates(v, measureText, options, localize);
  return {
    body: React.createElement(ParallelCoordinatesBody, { layout, options }),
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
