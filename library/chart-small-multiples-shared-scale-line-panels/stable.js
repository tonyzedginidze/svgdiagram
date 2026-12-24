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
  requiredExactText,
  requiredNumber,
  optionalUnit,
  requireList,
  seriesSchema,
  validSeries,
} from "svgdiagram-ai/kit";
import { layoutSmallMultiples, SmallMultiplesBody } from "./chart-small-multiples-shared-scale-line-panels.jsx";

export const id = "chart-small-multiples-shared-scale-line-panels";

const LIMITS = Object.freeze({ categories: [4, 12], series: [4, 12], nonnegative: false, additive: false });
const NAME_MAX = 28;
const LABEL_MAX = 28;

export const systemInstruction = `Show one measure for ${LIMITS.series[0]}–${LIMITS.series[1]} segments as a grid of small line panels that all share one value scale and the same ordered periods: sales growth by region, sign-ups by channel, churn by plan, traffic by market, utilization by site. A numbered shared period key retains every supplied period label, with matching period numbers beneath the lowest panel of each column. categories lists ${LIMITS.categories[0]}–${LIMITS.categories[1]} distinct, equally spaced periods in time order, each up to 24 characters. series holds one panel per segment, in the supplied order: a distinct name up to ${NAME_MAX} characters and exactly one finite value per period, all in one common unit. valueLabel (up to ${LABEL_MAX}) says what every panel's line measures, such as Monthly sales growth. Give reference only when the request supplies a comparison series repeated in every panel, such as a company average, plan or benchmark: its name up to ${NAME_MAX} characters and exactly one value per period in the same unit; never compute an average yourself. Give highlight with the exact name of one series only when the request focuses on it. Optional prefix up to 3 characters and suffix up to 12 preserve supplied units; omit unknown units. Never invent values or periods: every number comes from the request. ${presentationInstruction("that names the measure and the segments")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const SERIES = seriesSchema(LIMITS);

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    categories: SERIES.categories,
    series: SERIES.series,
    valueLabel: textSchema(LABEL_MAX),
    reference: {
      type: "object",
      properties: {
        name: textSchema(NAME_MAX),
        values: SERIES.series.items.properties.values,
      },
      required: ["name", "values"],
      additionalProperties: false,
    },
    highlight: {
      type: "object",
      properties: { name: textSchema(NAME_MAX) },
      required: ["name"],
      additionalProperties: false,
    },
    prefix: textSchema(3),
    suffix: textSchema(12),
  },
  required: ["categories", "series", "valueLabel"],
};

export const options = {
  ...Object.fromEntries(["cardShape", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validReference(value, categories, names) {
  requireObject(value, "reference");
  requireKnownFields(value, "reference", responseSchema.properties.reference.properties);
  const name = requiredText(value.name, "reference.name", { max: NAME_MAX });
  if (names.includes(name)) throw new TypeError("reference.name must differ from every series name");
  const values = requireList(value.values, "reference.values", { min: categories.length, max: categories.length, noun: "reference values, one per period" })
    .map((number, index) => requiredNumber(number, `reference.values[${index}]`));
  return { name, values };
}

function validHighlight(value, names) {
  requireObject(value, "highlight");
  requireKnownFields(value, "highlight", responseSchema.properties.highlight.properties);
  const name = requiredExactText(value.name, "highlight.name", { max: NAME_MAX });
  if (!names.includes(name)) throw new TypeError(`highlight.name must be the exact name of one series: ${names.join(", ")}`);
  return { name };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const content = validSeries(value, LIMITS);
  const names = content.series.map((entry) => entry.name);
  return {
    ...presentationText(value),
    ...content,
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LABEL_MAX }),
    ...(value.reference !== undefined && { reference: validReference(value.reference, content.categories, names) }),
    ...(value.highlight !== undefined && { highlight: validHighlight(value.highlight, names) }),
    ...Object.fromEntries(["prefix", "suffix"].map((field) => [field, optionalUnit(value[field], field, { max: field === "prefix" ? 3 : 12 })]).filter(([, unit]) => unit !== undefined)),
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSmallMultiples(parameters, measureText, options, localize);
  return {
    body: React.createElement(SmallMultiplesBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
