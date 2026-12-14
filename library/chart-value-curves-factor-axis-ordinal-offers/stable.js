import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  PLOT_STYLE_OPTIONS,
  presentationText,
  presentationInstruction,
  requireObject,
  requireList,
  requiredText,
  requiredExactText,
  requireDistinctText,
  requireKnownFields,
} from "svgdiagram-ai/kit";
import { layoutValueCurves, ValueCurvesBody } from "./chart-value-curves-factor-axis-ordinal-offers.jsx";

export const id = "chart-value-curves-factor-axis-ordinal-offers";

const LIMITS = Object.freeze({
  categories: [3, 10],
  category: 24,
  levelNames: [3, 5],
  levelName: 14,
  series: [2, 4],
  name: 28,
});

export const systemInstruction = `Compare two to four offerings across the same three to ten factors on one ordered scale, as a strategy canvas of value curves: products, services, vendors, plans, locations or a proposed offer against current alternatives. categories lists the factors in the order to read them, each 1–${LIMITS.category} characters and distinct. levelNames lists three to five distinct ordered levels from lowest to highest, each 1–${LIMITS.levelName} characters in the request's language, such as Low, Medium, High; levels are equally spaced ordinal positions, not measured scores or ratios. series lists each offering with a distinct name of 1–${LIMITS.name} characters and values, exactly one exact levelNames entry per category in category order. Judge each level relative to the other offerings from the request and your own knowledge of them; never invent numbers, prices, percentages or dates. Give highlight with the exact name of one offering only when the request focuses on one, such as its own or a proposed offer; otherwise omit it. ${presentationInstruction("that names the comparison")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    categories: {
      type: "array",
      minItems: LIMITS.categories[0],
      maxItems: LIMITS.categories[1],
      items: { type: "string", minLength: 1, maxLength: LIMITS.category },
    },
    levelNames: {
      type: "array",
      minItems: LIMITS.levelNames[0],
      maxItems: LIMITS.levelNames[1],
      items: { type: "string", minLength: 1, maxLength: LIMITS.levelName },
    },
    series: {
      type: "array",
      minItems: LIMITS.series[0],
      maxItems: LIMITS.series[1],
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string", minLength: 1, maxLength: LIMITS.name },
          values: {
            type: "array",
            minItems: LIMITS.categories[0],
            maxItems: LIMITS.categories[1],
            items: { type: "string", minLength: 1, maxLength: LIMITS.levelName },
          },
        },
        required: ["name", "values"],
      },
    },
    highlight: {
      type: "object",
      additionalProperties: false,
      properties: { name: { type: "string", minLength: 1, maxLength: LIMITS.name } },
      required: ["name"],
    },
  },
  required: ["categories", "levelNames", "series"],
};

export const options = {
  ...PLOT_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.categories, "categories", { min: LIMITS.categories[0], max: LIMITS.categories[1], noun: "factors" });
  const categories = value.categories.map((text, i) => requiredText(text, `categories[${i}]`, { max: LIMITS.category }));
  requireDistinctText(categories, "categories");
  requireList(value.levelNames, "levelNames", { min: LIMITS.levelNames[0], max: LIMITS.levelNames[1], noun: "levels" });
  const levelNames = value.levelNames.map((text, i) => requiredExactText(text, `levelNames[${i}]`, { max: LIMITS.levelName }));
  requireDistinctText(levelNames, "levelNames");
  requireList(value.series, "series", { min: LIMITS.series[0], max: LIMITS.series[1], noun: "offerings" });
  const series = value.series.map((entry, i) => {
    requireKnownFields(entry, `series[${i}]`, responseSchema.properties.series.items.properties);
    requireList(entry.values, `series[${i}].values`, { min: categories.length, max: categories.length, noun: "levels, one per category" });
    return {
      name: requiredExactText(entry.name, `series[${i}].name`, { max: LIMITS.name }),
      values: entry.values.map((level, j) => {
        const text = requiredExactText(level, `series[${i}].values[${j}]`, { max: LIMITS.levelName });
        if (!levelNames.includes(text)) throw new TypeError(`series[${i}].values[${j}] must be one of levelNames: ${levelNames.join(", ")}`);
        return text;
      }),
    };
  });
  requireDistinctText(series.map((entry) => entry.name), "series[].name");
  let highlight;
  if (value.highlight !== undefined) {
    requireKnownFields(value.highlight, "highlight", responseSchema.properties.highlight.properties);
    const name = requiredExactText(value.highlight.name, "highlight.name", { max: LIMITS.name });
    if (!series.some((entry) => entry.name === name)) throw new TypeError(`highlight.name must be the exact name of one series: ${series.map((entry) => entry.name).join(", ")}`);
    highlight = { name };
  }
  return { ...presentationText(value), categories, levelNames, series, ...(highlight && { highlight }) };
}

export function render({ title, subtext, ...content }, { measureText, options }) {
  const layout = layoutValueCurves(content, measureText, options);
  return {
    body: React.createElement(ValueCurvesBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
