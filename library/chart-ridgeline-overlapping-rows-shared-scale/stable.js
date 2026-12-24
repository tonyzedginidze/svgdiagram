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
import { layoutRidgeline, RidgelineBody } from "./chart-ridgeline-overlapping-rows-shared-scale.jsx";

export const id = "chart-ridgeline-overlapping-rows-shared-scale";

const LIMITS = Object.freeze({ categories: [6, 12], series: [5, 7], nonnegative: true, additive: false, prefix: 3, suffix: 12 });

export const systemInstruction = `Compare when five to seven series peak, and how the peak shifts from one series to the next, over six to twelve ordered periods, as a ridgeline: each series is a smooth filled area rising from its own baseline, the baselines stepped down the page over one shared period axis, every row on one shared value scale and tall enough to overlap the row behind it. It suits seasonal demand per product line, hourly visits per weekday, support load per region by month, energy use per building by hour, or sign-ups per campaign by week. categories lists the periods in order, each distinct and up to 24 characters. Each series has a distinct name up to 28 characters and exactly one finite nonnegative amount per period, in period order, all in one unit; supply 0 for a known zero and never omit a period. Every series has at least one amount above zero. List the series from the back row to the front row, in the request's order, or by when each one peaks when the request gives no order. The chart derives each series' highest amount and the period that reaches it, so never add them yourself. Give prefix (up to ${LIMITS.prefix} characters, such as $) and suffix (up to ${LIMITS.suffix} characters, such as k, %, MWh or visits) only when the request states the amounts' currency, unit or magnitude; otherwise omit them. Never invent amounts or periods: every number comes from the request. ${presentationInstruction("that names what the series measure")}`;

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
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  const content = validSeries(value, LIMITS);
  content.series.forEach((entry, i) => {
    if (!entry.values.some((amount) => amount > 0)) throw new TypeError(`series[${i}].values needs at least one amount above zero`);
  });
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return { ...presentationText(value), ...content, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }) };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRidgeline(parameters, measureText, options, localize);
  return {
    body: React.createElement(RidgelineBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
