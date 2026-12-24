import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  DESIGN_STYLE_OPTIONS,
  presentationText,
  presentationInstruction,
  requireObject,
  requireList,
  requiredText,
  requiredExactText,
  optionalText,
  optionalUnit,
  requiredNumber,
  requireDistinctText,
  requireKnownFields,
} from "svgdiagram-ai/kit";
import { layoutAnnotatedLine, AnnotatedLineBody } from "./chart-annotated-line-numbered-event-markers-callouts.jsx";

export const id = "chart-annotated-line-numbered-event-markers-callouts";

const LIMITS = Object.freeze({ periods: [6, 16], events: [2, 6], period: 10, heading: 28, label: 28, description: 48 });

export const systemInstruction = `Explain the turns in one measure over time as an annotated line chart: one metric over equal ordered periods as a line over a soft area, with supplied events pinned to their exact periods as numbered markers and short callouts. It suits monthly active users with launches and outages, revenue with pricing changes, support volume with policy changes, website traffic with campaigns and headcount with reorganisations. categories are ${LIMITS.periods[0]}–${LIMITS.periods[1]} distinct, equally spaced period labels up to ${LIMITS.period} characters in time order. values holds exactly one finite number per category, in one unit and magnitude, from the request; never invent or interpolate a value. valueLabel (up to ${LIMITS.heading} characters) names the measure, such as Monthly active users. events are ${LIMITS.events[0]}–${LIMITS.events[1]} things that happened, in time order, each at a different period: position is that exact category, label (up to ${LIMITS.label}) names the event, and description (optional, up to ${LIMITS.description}) adds one short fact about it, such as a date, size or scope. An event is noted at its period only: never write that it caused, drove or explains a change unless the request says so, and never invent events, dates or figures. Optional prefix up to 3 characters and suffix up to 12 preserve supplied units; omit unknown units. ${presentationInstruction("that names the measure and its time span")}`;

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
    values: { type: "array", items: { type: "number" }, minItems: LIMITS.periods[0], maxItems: LIMITS.periods[1] },
    valueLabel: textSchema(LIMITS.heading),
    events: { type: "array", items: eventSchema, minItems: LIMITS.events[0], maxItems: LIMITS.events[1] },
    prefix: textSchema(3),
    suffix: textSchema(12),
  },
  required: ["categories", "values", "valueLabel", "events"],
  additionalProperties: false,
};

export const options = {
  ...Object.fromEntries(["cardShape", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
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

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);
  requireList(v.categories, "categories", { min: LIMITS.periods[0], max: LIMITS.periods[1], noun: "periods" });
  const categories = v.categories.map((label, index) => requiredExactText(label, `categories[${index}]`, { max: LIMITS.period }));
  requireDistinctText(categories, "categories");
  requireList(v.values, "values", { min: categories.length, max: categories.length, noun: "values, one per category" });
  const values = v.values.map((value, index) => requiredNumber(value, `values[${index}]`));
  const prefix = optionalUnit(v.prefix, "prefix", { max: 3 }),
    suffix = optionalUnit(v.suffix, "suffix", { max: 12 });
  return {
    ...presentationText(v),
    categories,
    values,
    valueLabel: requiredText(v.valueLabel, "valueLabel", { max: LIMITS.heading }),
    events: validEvents(v.events, categories),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutAnnotatedLine(parameters, measureText, options, localize);
  return {
    body: React.createElement(AnnotatedLineBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
