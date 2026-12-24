import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireObject,
  requireKnownFields,
  requireList,
  requiredText,
  requiredNumber,
  requireDistinctText,
  optionalUnit,
} from "svgdiagram-ai/kit";
import { layoutSpiralPlot, SpiralPlotBody } from "./spiral-plot-seasonal-turns.jsx";

export const id = "spiral-plot-seasonal-turns";

const LIMITS = Object.freeze({ categories: [4, 12], series: [2, 4], category: 5, label: 6, valueLabel: 24, prefix: 3, suffix: 12 });

export const systemInstruction = `Show one quantity that repeats over a cycle, across ${LIMITS.series[0]} to ${LIMITS.series[1]} consecutive cycles, as a spiral plot: every cycle is one turn of a single spiral, so the same point of every cycle sits on the same spoke, and each value is a bar growing outward from the spiral with its length exact on one scale. It suits monthly orders, visitors, bookings, energy use or rainfall over a few years, or weekday traffic over a few weeks. valueLabel (up to ${LIMITS.valueLabel} characters) names the quantity in the request's terms, such as Orders per month. categories lists the ${LIMITS.categories[0]} to ${LIMITS.categories[1]} points of one cycle in order, each a distinct label up to ${LIMITS.category} characters, such as Jan or Mon. series lists the cycles in time order, each with a distinct label up to ${LIMITS.label} characters, such as 2024, and values, one finite nonnegative number for every category in the categories' order; at least one value is above zero. Give prefix (up to ${LIMITS.prefix} characters, such as $) and suffix (up to ${LIMITS.suffix} characters, such as k or MWh) only when the request states the values' currency, unit or magnitude; otherwise omit them. Never invent values, categories or cycles: every number comes from the request, and the chart derives each cycle's total and peak itself. ${presentationInstruction("that names the repeating quantity")}`;

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const SERIES_PROPERTIES = {
  label: text(LIMITS.label),
  values: { type: "array", minItems: LIMITS.categories[0], maxItems: LIMITS.categories[1], items: { type: "number", minimum: 0 } },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: text(LIMITS.valueLabel),
    categories: { type: "array", minItems: LIMITS.categories[0], maxItems: LIMITS.categories[1], items: text(LIMITS.category) },
    series: {
      type: "array",
      minItems: LIMITS.series[0],
      maxItems: LIMITS.series[1],
      items: { type: "object", additionalProperties: false, properties: SERIES_PROPERTIES, required: ["label", "values"] },
    },
    prefix: text(LIMITS.prefix),
    suffix: text(LIMITS.suffix),
  },
  required: ["valueLabel", "categories", "series"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel });
  const categories = requireList(value.categories, "categories", { min: LIMITS.categories[0], max: LIMITS.categories[1], noun: "categories" })
    .map((category, index) => requiredText(category, `categories[${index}]`, { max: LIMITS.category }));
  requireDistinctText(categories, "categories");
  const series = requireList(value.series, "series", { min: LIMITS.series[0], max: LIMITS.series[1], noun: "series" }).map((entry, index) => {
    requireObject(entry, `series[${index}]`);
    requireKnownFields(entry, `series[${index}]`, SERIES_PROPERTIES);
    return {
      label: requiredText(entry.label, `series[${index}].label`, { max: LIMITS.label }),
      values: requireList(entry.values, `series[${index}].values`, { min: categories.length, max: categories.length, noun: "values, one per category" })
        .map((amount, position) => requiredNumber(amount, `series[${index}].values[${position}]`, { min: 0 })),
    };
  });
  requireDistinctText(series.map((entry) => entry.label), "series labels");
  if (!series.some((entry) => entry.values.some((amount) => amount > 0))) throw new TypeError("At least one value must be above zero");
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return { ...presentationText(value), valueLabel, categories, series, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }) };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSpiralPlot(parameters, measureText, localize);
  return {
    body: React.createElement(SpiralPlotBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
