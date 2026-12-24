import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  DESIGN_STYLE_OPTIONS,
  presentationText,
  presentationInstruction,
  requireObject,
  requireKnownFields,
  requiredText,
  optionalUnit,
  requiredExactText,
  seriesSchema,
  validSeries,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { layoutGrowthColumns, GrowthColumnsBody } from "./chart-stacked-columns-totals-growth-rate-bracket.jsx";

export const id = "chart-stacked-columns-totals-growth-rate-bracket";

const LIMITS = Object.freeze({ categories: [3, 10], series: [1, 5], nonnegative: true, additive: true });

export const systemInstruction = `Show how a total grows over three to ten consecutive, evenly spaced periods (normally years) as stacked columns: one to five series stack into each period's column, the column total sits on top, and a bracket from the first to the last column carries the derived compound growth rate per supplied period (annual for annual periods). Suits market size by segment, revenue by product line, users by region, spend by category, capacity by technology. categories lists the periods in time order, each distinct and up to 24 characters; mark estimated or forecast periods as written in the request (2027E). Each series has a distinct name up to 28 characters and exactly one finite nonnegative amount per period in one common unit; supply 0 for a known zero and never omit a period. The first period's total must be positive. Optional prefix up to 3 characters and suffix up to 12 preserve the supplied unit. Give forecast with start, the exact name of the first forecast period, and label up to 16 characters (Forecast) only when the request marks later periods as forecasts; at least one actual period must precede it. Give span with start and end, the exact names of two periods, only when the request asks for the growth rate over a part of the range (the forecast years); its start total must be positive and it must differ from the whole range. The chart derives every total and growth rate itself: never compute them, and never invent amounts or periods; every number comes from the request. ${presentationInstruction("that names the growing total")}`;

const periodName = { type: "string", minLength: 1, maxLength: 24 };

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...seriesSchema(LIMITS),
    prefix: { type: "string", minLength: 1, maxLength: 3 },
    suffix: { type: "string", minLength: 1, maxLength: 12 },
    forecast: {
      type: "object",
      properties: { start: periodName, label: { type: "string", minLength: 1, maxLength: 16 } },
      required: ["start", "label"],
      additionalProperties: false,
    },
    span: {
      type: "object",
      properties: { start: periodName, end: periodName },
      required: ["start", "end"],
      additionalProperties: false,
    },
  },
  required: ["categories", "series"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function periodIndex(categories, value, field) {
  const name = requiredExactText(value, field, { max: 24 });
  const index = categories.indexOf(name);
  if (index < 0) throw new TypeError(`${field} must be the exact name of one period: ${categories.join(", ")}`);
  return { name, index };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const content = validSeries(value, LIMITS);
  const totals = content.categories.map((_, i) => sumAmounts(content.series.map((entry) => entry.values[i])));
  if (!(totals[0] > 0)) throw new TypeError(`The first period ${JSON.stringify(content.categories[0])} has a zero total; a growth rate needs a positive starting total`);
  const units = {};
  for (const field of ["prefix", "suffix"]) {
    const unit = optionalUnit(value[field], field, { max: field === "prefix" ? 3 : 12 });
    if (unit !== undefined) units[field] = unit;
  }
  let forecast;
  if (value.forecast !== undefined) {
    requireKnownFields(value.forecast, "forecast", responseSchema.properties.forecast.properties);
    const start = periodIndex(content.categories, value.forecast.start, "forecast.start");
    if (start.index === 0) throw new TypeError("forecast.start must follow at least one actual period");
    forecast = { start: start.name, label: requiredText(value.forecast.label, "forecast.label", { max: 16 }) };
  }
  let span;
  if (value.span !== undefined) {
    requireKnownFields(value.span, "span", responseSchema.properties.span.properties);
    const start = periodIndex(content.categories, value.span.start, "span.start");
    const end = periodIndex(content.categories, value.span.end, "span.end");
    if (end.index <= start.index) throw new TypeError("span.end must be a later period than span.start");
    if (start.index === 0 && end.index === content.categories.length - 1) throw new TypeError("span must cover part of the periods, not all of them");
    if (!(totals[start.index] > 0)) throw new TypeError(`span.start ${JSON.stringify(start.name)} has a zero total; a growth rate needs a positive starting total`);
    span = { start: start.name, end: end.name };
  }
  return { ...presentationText(value), ...content, ...units, ...(forecast && { forecast }), ...(span && { span }) };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutGrowthColumns(parameters, measureText, options, localize);
  return {
    body: React.createElement(GrowthColumnsBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
