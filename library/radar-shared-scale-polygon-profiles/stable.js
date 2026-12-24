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
  optionalUnit,
} from "svgdiagram-ai/kit";
import {
  RadarBody,
  layoutRadar,
} from "./radar-shared-scale-polygon-profiles.jsx";
export const id = "radar-shared-scale-polygon-profiles";
export const systemInstruction = `Compare one to three supplied numeric profiles on three to eight ordered, comparable dimensions. Give categories as distinct labels of 1–24 characters; scoreMax is the supplied positive common numeric maximum, and optional unit is 1–12 characters. Give series with distinct name of 1–28 and values in category order, exactly one per category, each between zero and scoreMax. Preserve numbers, names and dimension order. Use only a shared comparable scale; never invent scores, normalize unrelated units, reorder dimensions to inflate polygon area or infer an overall winner from the shape. Lines have distinct dash patterns and the key shows every exact value. ${presentationInstruction("that names the compared profiles")}`;
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    categories: {
      type: "array",
      minItems: 3,
      maxItems: 8,
      items: { type: "string", minLength: 1, maxLength: 24 },
    },
    scoreMax: { type: "number", exclusiveMinimum: 0 },
    unit: { type: "string", minLength: 1, maxLength: 12 },
    series: {
      type: "array",
      minItems: 1,
      maxItems: 3,
      items: {
        type: "object",
        properties: {
          name: { type: "string", minLength: 1, maxLength: 28 },
          values: {
            type: "array",
            minItems: 3,
            maxItems: 8,
            items: { type: "number", minimum: 0 },
          },
        },
        required: ["name", "values"],
      },
    },
  },
  required: ["categories", "scoreMax", "series"],
};
export const options = {
  ...PLOT_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(v) {
  requireObject(v, "parameters");
  requireList(v.categories, "categories", {
    min: 3,
    max: 8,
    noun: "dimensions",
  });
  const categories = v.categories.map((x, i) =>
    requiredText(x, `categories[${i}]`, { max: 24 }),
  );
  requireDistinctText(categories, "categories");
  const scoreMax = requiredNumber(v.scoreMax, "scoreMax");
  if (scoreMax <= 0) throw new TypeError("scoreMax must be positive");
  requireList(v.series, "series", { min: 1, max: 3, noun: "profiles" });
  const series = v.series.map((s, i) => {
    requireObject(s, `series[${i}]`);
    requireList(s.values, `series[${i}].values`, {
      min: categories.length,
      max: categories.length,
      noun: "scores",
    });
    return {
      name: requiredText(s.name, `series[${i}].name`, { max: 28 }),
      values: s.values.map((x, j) =>
        requiredNumber(x, `series[${i}].values[${j}]`, {
          min: 0,
          max: scoreMax,
        }),
      ),
    };
  });
  requireDistinctText(
    series.map((s) => s.name),
    "series[].name",
  );
  const unit = optionalUnit(v.unit, "unit", { max: 12 });
  return {
    ...presentationText(v),
    categories,
    scoreMax,
    ...(unit !== undefined && { unit }),
    series,
  };
}
export function render({ title, subtext, ...v }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRadar(v, measureText, options, localize);
  return {
    body: React.createElement(RadarBody, { layout, options }),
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
