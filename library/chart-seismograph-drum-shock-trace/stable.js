import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields,
  requireList, requireObject, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { SeismographBody, layoutSeismograph } from "./chart-seismograph-drum-shock-trace.jsx";

export const id = "chart-seismograph-drum-shock-trace";

const LIMITS = Object.freeze({ periods: [12, 40], events: [2, 5], period: 10, heading: 28, label: 24, description: 36, prefix: 3, suffix: 12 });

export const systemInstruction = `Show one non-negative intensity measure over equal ordered periods as a seismograph: a recording drum with its written paper unrolled into a strip, the trace swinging once per period as far above and below the centre line as that period's value, with a few supplied shocks pinned at their spikes. It suits incident severity by week, price volatility by day, support escalations by sprint, churn spikes by month and system load by hour. categories are ${LIMITS.periods[0]}–${LIMITS.periods[1]} distinct period labels up to ${LIMITS.period} characters, in time order. values holds exactly one finite number of zero or more per category, in one unit and magnitude, with at least one above zero, from the request; never invent or interpolate a value. valueLabel (up to ${LIMITS.heading} characters) names the measure, such as Peak severity score. events are ${LIMITS.events[0]}–${LIMITS.events[1]} things that happened, in time order, each at a different period: position is that exact category, label (up to ${LIMITS.label}) names the event, and description (optional, up to ${LIMITS.description}) adds one short fact about it. An event is noted at its period only: never write that it caused a spike unless the request says so, and never invent events, dates or figures. Optional prefix up to ${LIMITS.prefix} characters and suffix up to ${LIMITS.suffix} preserve supplied units; omit unknown units. ${presentationInstruction("that names the measure and its time span")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const eventSchema = {
  type: "object",
  properties: { position: textSchema(LIMITS.period), label: textSchema(LIMITS.label), description: textSchema(LIMITS.description) },
  required: ["position", "label"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    categories: { type: "array", items: textSchema(LIMITS.period), minItems: LIMITS.periods[0], maxItems: LIMITS.periods[1] },
    values: { type: "array", items: { type: "number", minimum: 0 }, minItems: LIMITS.periods[0], maxItems: LIMITS.periods[1] },
    valueLabel: textSchema(LIMITS.heading),
    events: { type: "array", items: eventSchema, minItems: LIMITS.events[0], maxItems: LIMITS.events[1] },
    prefix: textSchema(LIMITS.prefix),
    suffix: textSchema(LIMITS.suffix),
  },
  required: ["categories", "values", "valueLabel", "events"],
  additionalProperties: false,
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validEvents(events, categories) {
  requireList(events, "events", { min: LIMITS.events[0], max: LIMITS.events[1], noun: "events" });
  let previous = -1;
  return events.map((event, index) => {
    const field = `events[${index}]`;
    requireObject(event, field);
    requireKnownFields(event, field, eventSchema.properties);
    const position = requiredExactText(event.position, `${field}.position`, { max: LIMITS.period });
    const at = categories.indexOf(position);
    if (at < 0) throw new TypeError(`${field}.position must be one of the categories exactly; got ${JSON.stringify(position)}`);
    if (at <= previous) throw new TypeError(`${field}.position must come after the previous event's period; give events in time order, one per period`);
    previous = at;
    const description = optionalText(event.description, `${field}.description`, { max: LIMITS.description });
    return { position, label: requiredText(event.label, `${field}.label`, { max: LIMITS.label }), ...(description !== undefined && { description }) };
  });
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.categories, "categories", { min: LIMITS.periods[0], max: LIMITS.periods[1], noun: "periods" });
  const categories = value.categories.map((label, index) => requiredExactText(label, `categories[${index}]`, { max: LIMITS.period }));
  requireDistinctText(categories, "categories");
  requireList(value.values, "values", { min: categories.length, max: categories.length, noun: "values, one per category" });
  const values = value.values.map((amount, index) => requiredNumber(amount, `values[${index}]`, { min: 0 }));
  if (!values.some((amount) => amount > 0)) throw new TypeError("values needs at least one reading above zero for the trace to swing");
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix }), suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    categories,
    values,
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.heading }),
    events: validEvents(value.events, categories),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSeismograph(parameters, measureText, options, localize);
  return { body: React.createElement(SeismographBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText({ title, subtext }) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
