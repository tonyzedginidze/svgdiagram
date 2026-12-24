import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  seriesSchema,
  validSeries,
} from "svgdiagram-ai/kit";
import { StackedAreaBody, layoutStackedArea } from "./chart-isometric-stacked-area-joined-component-bands.jsx";

export const id = "chart-isometric-stacked-area-joined-component-bands";
const LIMITS = Object.freeze({ categories: [4, 6], series: [2, 3], nonnegative: true, additive: true });
const series = seriesSchema(LIMITS);
series.series.items.additionalProperties = false;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: 3 },
    suffix: { type: "string", minLength: 1, maxLength: 12 },
    categories: series.categories,
    series: series.series,
  },
  required: ["categories", "series"],
};

export const systemInstruction = `Show two or three additive components of one common nonnegative quantity across four to six supplied equally spaced ordered periods as one joined isometric stacked-area solid. Suitable for revenue by product line, headcount by department or spending by cost category over time. categories holds distinct period labels of up to 24 characters in source order. series holds distinct component names of up to 28 characters, in bottom-to-top source order, each with exactly one supplied finite nonnegative value per period. The components must be mutually exclusive parts of the same total with the same measurement unit and magnitude. The front cumulative boundaries use one shared zero and exact source sums; the outer silhouette and total labels show the combined amount. Straight boundaries connect only the supplied period stations as a standard area-chart convention, without adding observations, interpolation labels or a forecast. Uniform depth carries no amount. Direct latest labels retain every component, including one ending at zero; keep all-zero components and periods empty. Optional prefix of 1–3 characters and suffix of 1–12 identify the supplied common unit. Never infer missing amounts, normalize to 100%, invent values, units, dates or totals, or use independent measures as additive components. ${presentationInstruction("that names the common measure")}`;

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish,
  accent: { type: "color", label: "Component ramp", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const content = validSeries(value, LIMITS);
  value.series.forEach((entry, index) => requireKnownFields(entry, `series[${index}]`, series.series.items.properties));
  const prefix = optionalUnit(value.prefix, "prefix", { max: 3 });
  const suffix = optionalUnit(value.suffix, "suffix", { max: 12 });
  return {
    ...presentationText(value),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
    ...content,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutStackedArea(parameters, measureText, options, localize);
  return {
    body: React.createElement(StackedAreaBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
