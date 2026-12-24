import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireKnownFields, requireObject, seriesSchema, validSeries,
} from "svgdiagram-ai/kit";
import { AreaRibbonsBody, layoutAreaRibbons } from "./chart-isometric-area-ribbons-depth-lanes-end-values.jsx";

export const id = "chart-isometric-area-ribbons-depth-lanes-end-values";
const LIMITS = Object.freeze({ categories: [4, 10], series: [1, 3], nonnegative: true, additive: false, prefix: 3, suffix: 12 });

export const systemInstruction = `Show a trend of one nonnegative measure for one to three series over ${LIMITS.categories[0]}–${LIMITS.categories[1]} equally spaced ordered periods as isometric extruded area ribbons: each series is a thin wall standing in its own depth lane on one shared plinth, its top edge running straight between its exact values at the period stations on one common scale from a zero floor; the period labels sit on the plinth's front and each series' name and last value stand beside the foot of its ribbon's end. The layout chooses which lane each series stands in and spaces the lanes so no ribbon hides another's top. Suits monthly revenue by product, active users by platform over quarters, pipeline by stage over weeks or tickets by channel over months. categories lists the distinct periods in time order, each up to 24 characters. series holds one entry per series: a distinct name up to 28 characters and exactly one finite value of zero or more per period, all series in one common unit. Optional prefix of 1–${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1–${LIMITS.suffix} characters is the supplied common unit or magnitude; omit unknown units. Never invent numbers, percentages, amounts or dates: every value comes from the request. ${presentationInstruction("that names the measure")}`;

const series = seriesSchema(LIMITS);

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    categories: series.categories,
    series: series.series,
  },
  required: ["categories", "series"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const content = validSeries(value, LIMITS);
  value.series.forEach((entry, index) => requireKnownFields(entry, `series[${index}]`, responseSchema.properties.series.items.properties));
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return { ...presentationText(value), ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), ...content };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutAreaRibbons(chart, measureText, options, localize);
  return { body: React.createElement(AreaRibbonsBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
