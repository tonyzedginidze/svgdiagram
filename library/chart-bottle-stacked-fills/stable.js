import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireObject, requiredNumber, requiredText, seriesSchema,
  sumAmounts, validSeries,
} from "svgdiagram-ai/kit";
import { BottleFillsBody, layoutBottleFills } from "./chart-bottle-stacked-fills.jsx";

export const id = "chart-bottle-stacked-fills";

const LIMITS = Object.freeze({ categories: [3, 6], series: [2, 5], nonnegative: true, additive: true, unit: 28 });
const chartProperties = seriesSchema(LIMITS);
chartProperties.series.items.additionalProperties = false;

export const systemInstruction = `Compare how ${LIMITS.categories[0]} to ${LIMITS.categories[1]} totals are made up as identical glass bottles on one shared scale: each category is a bottle whose body runs from zero to the stated maximum, filled with stacked liquid layers, one per series, each exactly as tall as its value. Use it for revenue mix by region, time spent by activity per team, budget by cost type per department, headcount by level per office, or any parts of a total that share one unit.
Give the unit, up to ${LIMITS.unit} characters, naming what the values measure, such as USD millions or hours per week. Give maximum, the supplied upper limit that fills a bottle's body, at least the largest category total. Give ${LIMITS.categories[0]} to ${LIMITS.categories[1]} distinct categories in the supplied order, each up to 24 characters. Give ${LIMITS.series[0]} to ${LIMITS.series[1]} series in the supplied order, the first filling the bottom of every bottle, each with a distinct name up to 28 characters and exactly one supplied value of zero or more for each category, in category order. Totals are derived from the values. Use only supplied numbers, including the maximum; never invent, rescale, normalize or round them.
${presentationInstruction("that names the totals being broken down")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "What the values measure, such as USD millions." },
    maximum: { type: "number", exclusiveMinimum: 0, description: "Supplied value that fills a bottle's body exactly; every category total must be at most this." },
    ...chartProperties,
  },
  required: ["unit", "maximum", "categories", "series"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const unit = requiredText(value.unit, "unit", { max: LIMITS.unit });
  const maximum = requiredNumber(value.maximum, "maximum", { min: 0 });
  if (maximum === 0) throw new TypeError("maximum must be greater than 0");
  const chart = validSeries(value, LIMITS);
  value.series.forEach((entry, index) => requireKnownFields(entry, `series[${index}]`, chartProperties.series.items.properties));
  chart.categories.forEach((category, index) => {
    const total = sumAmounts(chart.series.map((entry) => entry.values[index]));
    if (total > maximum) throw new TypeError(`categories[${index}] (${category}) totals ${total}, above maximum ${maximum}; give a maximum at least as large as every total`);
  });
  return { ...presentationText(value), unit, maximum, ...chart };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBottleFills(parameters, measureText, options, localize);
  return { body: React.createElement(BottleFillsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
