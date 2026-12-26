import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctIdentifiers, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredExactText, requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { BusFactorCutColumnsBody, layoutBusFactorCutColumns } from "./chart-bus-factor-cut-columns.jsx";

export const id = "chart-bus-factor-cut-columns";
const LIMITS = Object.freeze({ categories: [4, 6], series: [3, 6], category: 24, name: 28, id: 3, majorityLabel: 16 });
const DISPLAY_ID = /^[A-Z][A-Z0-9]{0,2}$/;

export const systemInstruction = `Show how concentrated each of four to six wholes is among one shared set of three to six holders, as projected square prisms of equal height, one per category, each split into segments whose heights are exactly each holder's share of that category's whole, stacked largest first. Each prism is split apart at the derived majority cut: the fewest largest holders whose combined share is more than half, a count such as a bus factor, flagged when one holder alone has the majority. Every holder keeps one color and key in every prism. Suits changes per code module by contributor, revenue per product line by customer, spend per category by supplier or incidents per service by engineer. Give majorityLabel, 1–${LIMITS.majorityLabel} characters, naming the derived count in the request's terms, such as Bus factor or Key suppliers. Give categories in the supplied order, each 1–${LIMITS.category} characters. Give series, one per holder in the supplied order, each with an id of 1–${LIMITS.id} capital letters or digits starting with a letter (initials, distinct for every holder, drawn on the segments), a distinct name of 1–${LIMITS.name} characters and exactly one whole-number count of zero or more per category, in category order; zero means the holder has no part of that category. Every category needs a count above zero, and every holder a count above zero somewhere. Counts are supplied whole numbers of one shared unit; shares, the order within each prism and the majority count derive from them. Never invent numbers, percentages, amounts or dates. ${presentationInstruction("that names what is held and by whom")}`;

const seriesItem = {
  type: "object",
  additionalProperties: false,
  properties: {
    id: { type: "string", minLength: 1, maxLength: LIMITS.id },
    name: { type: "string", minLength: 1, maxLength: LIMITS.name },
    values: { type: "array", minItems: LIMITS.categories[0], maxItems: LIMITS.categories[1], items: { type: "integer", minimum: 0 } },
  },
  required: ["id", "name", "values"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    majorityLabel: { type: "string", minLength: 1, maxLength: LIMITS.majorityLabel },
    categories: { type: "array", minItems: LIMITS.categories[0], maxItems: LIMITS.categories[1], items: { type: "string", minLength: 1, maxLength: LIMITS.category } },
    series: { type: "array", minItems: LIMITS.series[0], maxItems: LIMITS.series[1], items: seriesItem },
  },
  required: ["majorityLabel", "categories", "series"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const majorityLabel = requiredText(value.majorityLabel, "majorityLabel", { max: LIMITS.majorityLabel });
  const categories = requireList(value.categories, "categories", { min: LIMITS.categories[0], max: LIMITS.categories[1], noun: "categories" })
    .map((label, index) => requiredText(label, `categories[${index}]`, { max: LIMITS.category }));
  requireDistinctText(categories, "categories");
  const series = requireList(value.series, "series", { min: LIMITS.series[0], max: LIMITS.series[1], noun: "series" }).map((entry, index) => {
    const field = `series[${index}]`;
    requireObject(entry, field);
    requireKnownFields(entry, field, seriesItem.properties);
    const key = requiredExactText(entry.id, `${field}.id`, { max: LIMITS.id });
    if (!DISPLAY_ID.test(key)) throw new TypeError(`${field}.id must be 1–3 capital letters or digits starting with a letter, such as AR; received "${key}"`);
    const values = requireList(entry.values, `${field}.values`, { min: categories.length, max: categories.length, noun: "counts, one per category" })
      .map((count, column) => requiredNumber(count, `${field}.values[${column}]`, { min: 0, integer: true }));
    if (values.every((count) => count === 0)) throw new TypeError(`${field} has no count above zero; list only holders with a part of some category`);
    return { id: key, name: requiredText(entry.name, `${field}.name`, { max: LIMITS.name }), values };
  });
  requireDistinctIdentifiers(series.map((entry) => entry.id), "series ids");
  requireDistinctText(series.map((entry) => entry.name), "series names");
  categories.forEach((category, column) => {
    const total = requiredNumber(sumAmounts(series.map((entry) => entry.values[column])), `categories[${column}] total`, { integer: true });
    if (total === 0) throw new TypeError(`categories[${column}] "${category}" has no count above zero; every category needs at least one holder`);
  });
  return { ...presentationText(value), majorityLabel, categories, series };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBusFactorCutColumns(chart, measureText, options, localize);
  return { body: React.createElement(BusFactorCutColumnsBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
