import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  DESIGN_STYLE_OPTIONS,
  presentationText,
  presentationInstruction,
  requireObject,
  optionalUnit,
  seriesSchema,
  validSeries,
} from "svgdiagram-ai/kit";
import { layoutStreamGraph, StreamGraphBody } from "./chart-stream-graph-centered-bands-in-band-names-end-amounts.jsx";

export const id = "chart-stream-graph-centered-bands-in-band-names-end-amounts";

const LIMITS = Object.freeze({ categories: [4, 12], series: [2, 7], nonnegative: true, additive: true, prefix: 3, suffix: 12 });

export const systemInstruction = `Show how the parts of one changing total rise, fade and replace each other over four to twelve ordered periods, as a stream graph: two to seven smooth bands stacked around a centered midline, each band as thick as its amount, so the whole silhouette swells and narrows with the total. It suits traffic by channel per year, revenue by product line per quarter, support tickets by topic per month, energy by source per decade, or listening by format. categories lists the periods in time order, each distinct and up to 24 characters. Each series has a distinct name up to 28 characters and exactly one finite nonnegative amount per period, in period order, all in one additive unit; supply 0 for a known zero and never omit a period. At least one amount is above zero. List the series from the top band to the bottom band, placing steadier series in the middle and the ones that change most at the top and bottom when the request gives no order. The chart derives every period total and shows each series' first and last amount, so never add totals or convert the amounts yourself. Give prefix (up to ${LIMITS.prefix} characters, such as $) and suffix (up to ${LIMITS.suffix} characters, such as M, %, TWh or tickets) only when the request states the amounts' currency, unit or magnitude; otherwise omit them. Never invent amounts or periods: every number comes from the request. ${presentationInstruction("that names the changing total")}`;

const unitText = (maxLength) => ({ type: "string", minLength: 1, maxLength });

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...seriesSchema(LIMITS),
    prefix: unitText(LIMITS.prefix),
    suffix: unitText(LIMITS.suffix),
  },
  required: ["categories", "series"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  const content = validSeries(value, LIMITS);
  if (!content.series.some((entry) => entry.values.some((amount) => amount > 0))) {
    throw new TypeError("At least one series amount must be above zero");
  }
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return { ...presentationText(value), ...content, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }) };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutStreamGraph(parameters, measureText, options, localize);
  return {
    body: React.createElement(StreamGraphBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
