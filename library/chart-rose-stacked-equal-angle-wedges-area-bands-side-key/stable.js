import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requiredText,
  seriesSchema,
  sumAmounts,
  validSeries,
} from "svgdiagram-ai/kit";
import { StackedRoseBody, layoutStackedRose } from "./chart-rose-stacked-equal-angle-wedges-area-bands-side-key.jsx";

export const id = "chart-rose-stacked-equal-angle-wedges-area-bands-side-key";

const LIMITS = Object.freeze({
  categories: [6, 12],
  series: [2, 4],
  nonnegative: true,
  additive: true,
  valueLabel: 40,
  prefix: 3,
  suffix: 12,
});

const properties = {
  ...seriesSchema(LIMITS),
  valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
  prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
  suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
};

properties.series.items.additionalProperties = false;

export const systemInstruction = `Show ${LIMITS.series[0]} to ${LIMITS.series[1]} additive parts of one measure across ${LIMITS.categories[0]} to ${LIMITS.categories[1]} categories of a cycle as a stacked rose (Nightingale's polar-area chart): equal-angle wedges clockwise from the top in the supplied category order, each wedge split into bands stacked from the centre outward in the supplied series order, every band's area exactly proportional to its value from a shared zero at the centre. It suits how a total and its make-up change around a cycle: incidents by cause per month, support tickets by channel per month, energy use by source per month. Give categories as labels of 1–24 characters (the wedges, such as months). Give series, each with a distinct name of 1–28 characters and values: exactly one finite nonnegative number per category, in category order; the parts must share one unit and add up to a meaningful total. Give valueLabel of 1–${LIMITS.valueLabel} characters naming what the values measure in the request's terms. Optional prefix of 1–${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1–${LIMITS.suffix} characters is the supplied common unit or magnitude; omit unknown units. Keep the supplied orders and exact values; never sort, round, invent values or mix incomparable quantities. Zero is valid and draws no band; at least one value is positive. Never invent numbers, percentages, amounts or dates. ${presentationInstruction("that names the measure")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties },
  required: ["categories", "series", "valueLabel"],
};

export const options = {
  ...Object.fromEntries(["colors", "palette", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const content = validSeries(value, LIMITS);
  value.series.forEach((entry, index) => requireKnownFields(entry, `series[${index}]`, properties.series.items.properties));
  if (!(sumAmounts(content.series.flatMap((entry) => entry.values)) > 0)) throw new TypeError("series need at least one positive value");
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    ...content,
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutStackedRose(parameters, measureText, options, localize);
  return {
    body: React.createElement(StackedRoseBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
