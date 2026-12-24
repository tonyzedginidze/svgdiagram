import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  calendarDay,
  optionalText,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredNumber,
  requiredText,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { ValueStemsBody, layoutValueStems } from "./timeline-dated-value-stems-proportional-axis-label-cards.jsx";

export const id = "timeline-dated-value-stems-proportional-axis-label-cards";

const LIMITS = Object.freeze({ events: { min: 3, max: 10 }, label: 24, description: 32, valueLabel: 28, totalLabel: 20, prefix: 3, suffix: 12, years: 40 });

export const systemInstruction = `Show three to ten dated events that each carry one amount of the same measure, as vertical stems on a proportional calendar axis: each stem stands at its event's exact date, and its height is exactly its amount above one shared zero. Use it for funding rounds over a company's history, product launches with their first-year revenue, major contracts won, or donations received. Give events in chronological order, each with a distinct label of 1–${LIMITS.label} characters, date as an actual Gregorian date in exact YYYY-MM-DD format, value as a finite number from zero, and an independently optional description of 1–${LIMITS.description} characters (such as who led a round). All dates fall within ${LIMITS.years} calendar years. valueLabel (1–${LIMITS.valueLabel}) names what stem height shows, such as "Amount raised". Optional prefix (1–${LIMITS.prefix}) is the supplied common currency symbol or code; optional suffix (1–${LIMITS.suffix}) the supplied common unit or magnitude. Give totalLabel (1–${LIMITS.totalLabel}) only when the request asks for the combined amount; the total is derived from the values. Use only dates and amounts the request supplies: never invent, round or estimate them, and never invent a day for a date known only to the month or year. ${presentationInstruction("that names the measure over time")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    totalLabel: { type: "string", minLength: 1, maxLength: LIMITS.totalLabel },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    events: {
      type: "array",
      minItems: LIMITS.events.min,
      maxItems: LIMITS.events.max,
      items: {
        type: "object",
  additionalProperties: false,
        properties: {
          label: { type: "string", minLength: 1, maxLength: LIMITS.label },
          date: { type: "string", minLength: 10, maxLength: 10, pattern: "^(?!0000)\\d{4}-\\d{2}-\\d{2}$" },
          value: { type: "number", minimum: 0 },
          description: { type: "string", minLength: 1, maxLength: LIMITS.description },
        },
        required: ["label", "date", "value"],
      },
    },
  },
  required: ["valueLabel", "events"],
};

export const options = {
  ...Object.fromEntries(["colors", "palette", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.events, "events", { ...LIMITS.events, noun: "events" });
  const events = value.events.map((event, index) => {
    const field = `events[${index}]`;
    requireObject(event, field);
    requireKnownFields(event, field, responseSchema.properties.events.items.properties);
    const date = requiredText(event.date, `${field}.date`, { min: 10, max: 10 });
    calendarDay(date, `${field}.date`);
    const description = optionalText(event.description, `${field}.description`, { max: LIMITS.description });
    return {
      label: requiredText(event.label, `${field}.label`, { max: LIMITS.label }),
      date,
      value: requiredNumber(event.value, `${field}.value`, { min: 0 }),
      ...(description !== undefined && { description }),
    };
  });
  requireDistinctText(events.map(({ label }) => label), "events[].label");
  const days = events.map(({ date }) => calendarDay(date, "date"));
  days.slice(1).forEach((day, index) => {
    if (day < days[index]) throw new TypeError(`events must be in chronological order; ${events[index + 1].date} comes before ${events[index].date}`);
  });
  const span = Number(events.at(-1).date.slice(0, 4)) - Number(events[0].date.slice(0, 4)) + 1;
  if (span > LIMITS.years) throw new TypeError(`event dates must fall within ${LIMITS.years} calendar years; they span ${span}`);
  const totalLabel = optionalText(value.totalLabel, "totalLabel", { max: LIMITS.totalLabel });
  if (totalLabel !== undefined && !Number.isFinite(sumAmounts(events.map(event => event.value)))) throw new TypeError("Event values must sum to a finite total when totalLabel is supplied");
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    ...(totalLabel !== undefined && { totalLabel }),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
    events,
  };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutValueStems(chart, measureText, options, localize);
  return {
    body: React.createElement(ValueStemsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
