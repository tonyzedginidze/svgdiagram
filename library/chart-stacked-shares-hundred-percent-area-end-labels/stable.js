import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  DESIGN_STYLE_OPTIONS,
  presentationText,
  presentationInstruction,
  requireObject,
  requireKnownFields,
  requiredExactText,
  optionalUnit,
  seriesSchema,
  validSeries,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { layoutShareArea, ShareAreaBody } from "./chart-stacked-shares-hundred-percent-area-end-labels.jsx";

export const id = "chart-stacked-shares-hundred-percent-area-end-labels";

const LIMITS = Object.freeze({ categories: [4, 12], series: [2, 7], nonnegative: true, additive: true, unit: 12 });

export const systemInstruction = `Show how one whole divides among two to seven series over four to twelve ordered periods, as stacked areas that fill each period to 100% of its own total: market or platform share by year, revenue mix by product line per quarter, traffic by channel per month, workforce by region, energy mix by source. categories lists the periods in time order, each distinct and up to 24 characters. Each series has a distinct name up to 28 characters and exactly one finite nonnegative amount per period, in period order, all in one common unit; supply 0 for a known zero and never omit a period. Every period's total must be positive. Amounts may be counts, money or percentages: the chart derives each share from its period's total and lists every amount with the period totals under the chart, so never convert or normalize them yourself. Give unit (up to ${LIMITS.unit} characters, such as $M, units, TWh or %) when the request states the amounts' unit or magnitude; otherwise omit it. Give highlight with the exact name of one series only when the request focuses on it; otherwise omit it. Never invent amounts or periods: every number comes from the request. ${presentationInstruction("that names the divided whole")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...seriesSchema(LIMITS),
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    highlight: {
      type: "object",
      properties: { name: { type: "string", minLength: 1, maxLength: 28 } },
      required: ["name"],
      additionalProperties: false,
    },
  },
  required: ["categories", "series"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

export function validate(value) {
  requireObject(value, "parameters");
  const content = validSeries(value, LIMITS);
  content.categories.forEach((category, i) => {
    if (!(sumAmounts(content.series.map((entry) => entry.values[i])) > 0)) {
      throw new TypeError(`Period ${JSON.stringify(category)} has a zero total; every period needs a positive total to divide into shares`);
    }
  });
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  let highlight;
  if (value.highlight !== undefined) {
    requireObject(value.highlight, "highlight");
    requireKnownFields(value.highlight, "highlight", responseSchema.properties.highlight.properties);
    const name = requiredExactText(value.highlight.name, "highlight.name", { max: 28 });
    if (!content.series.some((entry) => entry.name === name)) {
      throw new TypeError(`highlight.name must be the exact name of one series: ${content.series.map((entry) => entry.name).join(", ")}`);
    }
    highlight = { name };
  }
  return { ...presentationText(value), ...content, ...(unit !== undefined && { unit }), ...(highlight && { highlight }) };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutShareArea(parameters, measureText, options, localize);
  return {
    body: React.createElement(ShareAreaBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
