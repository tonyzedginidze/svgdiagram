import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  DESIGN_STYLE_OPTIONS,
  presentationText,
  presentationInstruction,
  requireObject,
  requiredNumber,
  seriesSchema,
  validSeries,
  sumAmounts,
  optionalUnit,
} from "svgdiagram-ai/kit";
import { layoutMarimekko, MarimekkoBody } from "./chart-marimekko-variable-width-columns-stacked-shares.jsx";

export const id = "chart-marimekko-variable-width-columns-stacked-shares";

const LIMITS = Object.freeze({ categories: [2, 6], series: [2, 5], nonnegative: true, additive: true });

export const systemInstruction = `Show a two-way breakdown of one additive total as a Marimekko chart: 2–6 ordered categories become columns whose widths are their share of the grand total, and 2–5 ordered series stack inside every column at their share of that column. It suits market share by segment and competitor, revenue by region and product line, headcount by department and level, or budget by program and cost type. categories are distinct column names up to 24 characters. Each series has a distinct name up to 28 characters and exactly one finite nonnegative amount per category, in category order; supply 0 for a known zero, never omit a pair. All amounts share one unit and magnitude. Optional prefix up to 3 characters and suffix up to 12 preserve supplied units; omit unknown units. Never invent amounts: every number comes from the request. ${presentationInstruction("that names the measured total")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...seriesSchema(LIMITS),
    prefix: { type: "string", minLength: 1, maxLength: 3 },
    suffix: { type: "string", minLength: 1, maxLength: 12 },
  },
  required: ["categories", "series"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

export function validate(value) {
  requireObject(value, "parameters");
  const content = validSeries(value, LIMITS);
  requiredNumber(sumAmounts(content.series.flatMap((entry) => entry.values)), "grand total");
  const prefix = optionalUnit(value.prefix, "prefix", { max: 3 });
  const suffix = optionalUnit(value.suffix, "suffix", { max: 12 });
  return {
    ...presentationText(value),
    ...content,
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMarimekko(parameters, measureText, options, localize);
  return {
    body: React.createElement(MarimekkoBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
