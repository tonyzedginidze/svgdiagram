import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireKnownFields, requireObject, seriesSchema, validSeries } from "svgdiagram-ai/kit";
import { StackedPrismColumnsBody, layoutStackedPrismColumns } from "./chart-isometric-stacked-prism-columns-segment-values.jsx";

export const id = "chart-isometric-stacked-prism-columns-segment-values";
const LIMITS = Object.freeze({ categories: [3, 8], series: [2, 4], nonnegative: true, additive: true, prefix: 3, suffix: 12 });

export const systemInstruction = `Show two to four additive series of one nonnegative measure across three to eight categories as projected square prisms standing corner-on in one row on a shared floor, each prism split into stacked segments whose heights are exactly proportional to the series values on one common scale, with every segment's exact value and the column total shown. Suits revenue by region split by product line, headcount by department split by level, support tickets by month split by channel or spend by quarter split by cost type. Give categories in the supplied order, each 1–24 characters. Give series in the supplied order, the first drawn at the bottom of every column, each with a distinct name of 1–28 characters and exactly one finite value of zero or more per category, in category order. The series must share one unit and add up to a meaningful total; keep zero values as zero. Optional prefix of 1–${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1–${LIMITS.suffix} characters is the supplied common unit or magnitude. Keep the supplied order and values exactly; never sort without an explicit request, invent values, round amounts or mix incomparable quantities. Never invent numbers, percentages, amounts or dates. ${presentationInstruction("that names the measure and how it is split")}`;

const seriesProperties = seriesSchema(LIMITS);
seriesProperties.series.items.additionalProperties = false;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    ...seriesProperties,
  },
  required: ["categories", "series"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const chart = validSeries(value, LIMITS);
  value.series.forEach((entry, index) => requireKnownFields(entry, `series[${index}]`, seriesProperties.series.items.properties));
  return { ...presentationText(value), ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), ...chart };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutStackedPrismColumns(chart, measureText, options, localize);
  return { body: React.createElement(StackedPrismColumnsBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
