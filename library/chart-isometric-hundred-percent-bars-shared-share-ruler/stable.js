import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireObject,
  requirePercentageTotal,
  requiredNumber,
  seriesSchema,
  validSeries,
} from "svgdiagram-ai/kit";
import {
  HundredPercentBarsBody,
  layoutHundredPercentBars,
} from "./chart-isometric-hundred-percent-bars-shared-share-ruler.jsx";

export const id = "chart-isometric-hundred-percent-bars-shared-share-ruler";

const LIMITS = Object.freeze({ categories: [2, 3], series: [2, 3], nonnegative: true });
const properties = seriesSchema(LIMITS);
properties.series.items.additionalProperties = false;
properties.series.items.properties.values.items.maximum = 100;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties },
  required: ["categories", "series"],
};

export const systemInstruction = `Compare two or three complete percentage compositions as equal-length stacked solid bars in parallel depth lanes. Suitable for revenue mix by region, budget allocation by team or workforce mix by office. Give categories in supplied order, each distinct and up to 24 characters. Give two or three shared component series in supplied order, each with a distinct name up to 28 characters and exactly one supplied finite percentage from 0 to 100 for each category. Every category must total 100 across all series. Preserve supplied values, zero components and both orders exactly. Do not normalize amounts into percentages, invent missing shares, infer a larger total, or treat independent rates as parts of a whole. Bar thickness and lane spacing carry no data; segment lengths alone encode percentages. Component letters in the key identify source order, never rank. Narrow or zero segments retain their exact values in the compact keyed caption beside their bar. Never invent numbers, amounts, dates or performance claims. ${presentationInstruction("that names the compositions being compared")}`;

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish, palette: DESIGN_STYLE_OPTIONS.palette };

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const chart = validSeries(value, LIMITS);
  value.series.forEach((entry, seriesIndex) => {
    requireKnownFields(entry, `series[${seriesIndex}]`, properties.series.items.properties);
    entry.values.forEach((amount, categoryIndex) => {
      requiredNumber(amount, `series[${seriesIndex}].values[${categoryIndex}]`, { min: 0, max: 100 });
    });
  });
  chart.categories.forEach((_, index) => {
    requirePercentageTotal(chart.series.map(entry => entry.values[index]), `categories[${index}] shares`);
  });
  return { ...presentationText(value), ...chart };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutHundredPercentBars(parameters, measureText, options, localize);
  return {
    body: React.createElement(HundredPercentBarsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
