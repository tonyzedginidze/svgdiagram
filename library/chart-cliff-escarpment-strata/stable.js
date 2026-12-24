import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requiredExactText,
  requiredText,
  seriesSchema,
  sumAmounts,
  validSeries,
} from "svgdiagram-ai/kit";
import { CliffStrataBody, layoutCliffStrata } from "./chart-cliff-escarpment-strata.jsx";

export const id = "chart-cliff-escarpment-strata";
const LIMITS = Object.freeze({ categories: [4, 10], series: [2, 6], nonnegative: true, additive: true });
const HEADINGS = Object.freeze({ eventLabel: 24, changeLabel: 20, afterLabel: 32, totalLabel: 20 });
const series = seriesSchema(LIMITS);
series.series.items.additionalProperties = false;
series.series.items.properties.period = {
  type: "string", minLength: 1, maxLength: 24,
  description: "Exact category label of the first period after this stream's event, such as its patent expiry. Omit for streams without an event.",
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: 3 },
    suffix: { type: "string", minLength: 1, maxLength: 12 },
    eventLabel: { type: "string", minLength: 1, maxLength: HEADINGS.eventLabel },
    changeLabel: { type: "string", minLength: 1, maxLength: HEADINGS.changeLabel },
    afterLabel: { type: "string", minLength: 1, maxLength: HEADINGS.afterLabel },
    totalLabel: { type: "string", minLength: 1, maxLength: HEADINGS.totalLabel },
    categories: series.categories,
    series: series.series,
  },
  required: ["eventLabel", "changeLabel", "afterLabel", "totalLabel", "categories", "series"],
};

export const systemInstruction = `Show two to six additive streams of one common nonnegative quantity across four to ten supplied equally spaced ordered periods as one extruded stepped landform, where streams fall off sheer cliffs at a supplied event. Suitable for drug revenue by brand around patent expiries, recurring revenue by contract around contract ends, licence or subsidy income around expiry dates, or product sales around end of support. categories holds distinct period labels of up to 24 characters in time order. series holds distinct stream names of up to 28 characters, bottom to top, each with exactly one supplied finite nonnegative value per period; the streams must be mutually exclusive parts of one total in one unit and magnitude. A stream's optional period is the exact category label of the first period after its event, never the first category; omit it for streams without an event. At least one stream has a period. Order series so streams without an event come first and the rest follow from the latest event to the earliest, so the earliest event's stream is on top. eventLabel of up to 24 characters names the event, such as Patent expiry. changeLabel of up to 20 characters follows each derived change against the previous period, such as vs prior year. afterLabel of up to 32 characters keys the faded part of a stream after its event, such as After patent expiry. totalLabel of up to 20 characters heads the derived totals per period. Optional prefix of 1–3 characters and suffix of 1–12 identify the supplied unit. Never infer missing amounts or event periods, invent values, units or dates, or combine independent measures. ${presentationInstruction("that names the measure and the event")}`;

export const options = {
  accent: { type: "color", label: "Strata ramp", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const content = validSeries(value, LIMITS);
  const withEvents = content.series.map((entry, index) => {
    const raw = value.series[index];
    requireKnownFields(raw, `series[${index}]`, series.series.items.properties);
    if (raw.period === undefined) return entry;
    const period = requiredExactText(raw.period, `series[${index}].period`, { max: 24 });
    const at = content.categories.indexOf(period);
    if (at < 0) throw new TypeError(`series[${index}].period "${period}" must be one of the categories`);
    if (at === 0) throw new TypeError(`series[${index}].period cannot be the first category: the change needs a previous period`);
    return { ...entry, period };
  });
  if (!withEvents.some(entry => entry.period !== undefined)) throw new TypeError("At least one series needs an event period");
  const order = withEvents.map(entry => entry.period === undefined ? Infinity : content.categories.indexOf(entry.period));
  order.slice(1).forEach((rank, index) => {
    if (rank > order[index]) {
      throw new TypeError(`series[${index + 1}] must not sit above series[${index}]: order streams without an event first, then from the latest event period to the earliest`);
    }
  });
  if (content.categories.every((_, period) => sumAmounts(content.series.map(entry => entry.values[period])) === 0)) {
    throw new TypeError("At least one period needs a positive total");
  }
  const headings = Object.fromEntries(Object.entries(HEADINGS)
    .map(([field, max]) => [field, requiredText(value[field], field, { max })]));
  const prefix = optionalUnit(value.prefix, "prefix", { max: 3 });
  const suffix = optionalUnit(value.suffix, "suffix", { max: 12 });
  return {
    ...presentationText(value),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
    ...headings,
    categories: content.categories,
    series: withEvents,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCliffStrata(parameters, measureText, localize);
  return {
    body: React.createElement(CliffStrataBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
