import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { EraBandsBody, layoutEraBands } from "./timeline-era-bands-header-strip-alternating-event-cards.jsx";

export const id = "timeline-era-bands-header-strip-alternating-event-cards";

const LIMITS = Object.freeze({ phases: { min: 2, max: 5 }, events: { min: 4, max: 12 }, phaseTitle: 24, eventTitle: 32, description: 40, years: 60, perYear: 2 });
const YEAR = Object.freeze({ type: "string", minLength: 4, maxLength: 4, pattern: "^(?!0000)\\d{4}$" });

export const systemInstruction = `Show two to five named eras as tinted bands across a proportional year axis, with four to twelve dated events placed inside the era of their year. Use it for a company history across leadership or strategy eras, product generations with their launches, policy periods with key decisions, or a career across roles. Give phases in time order, each with a distinct title of 1–${LIMITS.phaseTitle} characters naming the era, start and end as four-digit years (both included, start no later than end); eras never overlap, and years between eras may stay outside every era. Give events in chronological order, each with a title of 1–${LIMITS.eventTitle} characters, year as a four-digit year from the first era's start to the last era's end, and an independently optional description of 1–${LIMITS.description} characters with one specific fact. At most ${LIMITS.perYear} events share a year, and all years fall within ${LIMITS.years} years. Use only years the request supplies or that follow from it: never invent or estimate a year, and leave out events whose year is unknown. ${presentationInstruction("that names the history")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    phases: {
      type: "array",
      minItems: LIMITS.phases.min,
      maxItems: LIMITS.phases.max,
      items: {
        type: "object",
  additionalProperties: false,
        properties: {
          title: { type: "string", minLength: 1, maxLength: LIMITS.phaseTitle },
          start: YEAR,
          end: YEAR,
        },
        required: ["title", "start", "end"],
      },
    },
    events: {
      type: "array",
      minItems: LIMITS.events.min,
      maxItems: LIMITS.events.max,
      items: {
        type: "object",
  additionalProperties: false,
        properties: {
          title: { type: "string", minLength: 1, maxLength: LIMITS.eventTitle },
          year: YEAR,
          description: { type: "string", minLength: 1, maxLength: LIMITS.description },
        },
        required: ["title", "year"],
      },
    },
  },
  required: ["phases", "events"],
};

export const options = {
  ...Object.fromEntries(["colors", "palette", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function requiredYear(value, field) {
  if (typeof value !== "string" || !/^\d{4}$/.test(value) || value === "0000") throw new TypeError(`${field} must be a four-digit year from 0001 to 9999`);
  return value;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.phases, "phases", { ...LIMITS.phases, noun: "phases" });
  requireList(value.events, "events", { ...LIMITS.events, noun: "events" });
  const phases = value.phases.map((phase, index) => {
    const field = `phases[${index}]`;
    requireObject(phase, field);
    requireKnownFields(phase, field, responseSchema.properties.phases.items.properties);
    const start = requiredYear(phase.start, `${field}.start`);
    const end = requiredYear(phase.end, `${field}.end`);
    if (Number(end) < Number(start)) throw new TypeError(`${field} ends in ${end}, before it starts in ${start}`);
    return { title: requiredText(phase.title, `${field}.title`, { max: LIMITS.phaseTitle }), start, end };
  });
  requireDistinctText(phases.map(({ title }) => title), "phases[].title");
  phases.slice(1).forEach((phase, index) => {
    if (Number(phase.start) <= Number(phases[index].end)) throw new TypeError(`phases must be in time order without overlapping; ${phase.title} starts in ${phase.start}, before ${phases[index].title} ends in ${phases[index].end}`);
  });
  const first = Number(phases[0].start), last = Number(phases.at(-1).end);
  if (last - first + 1 > LIMITS.years) throw new TypeError(`the eras must fall within ${LIMITS.years} years; they span ${last - first + 1}`);
  const events = value.events.map((event, index) => {
    const field = `events[${index}]`;
    requireObject(event, field);
    requireKnownFields(event, field, responseSchema.properties.events.items.properties);
    const year = requiredYear(event.year, `${field}.year`);
    if (Number(year) < first || Number(year) > last) throw new TypeError(`${field}.year ${year} falls outside the eras, ${phases[0].start} to ${phases.at(-1).end}`);
    const description = optionalText(event.description, `${field}.description`, { max: LIMITS.description });
    return { title: requiredText(event.title, `${field}.title`, { max: LIMITS.eventTitle }), year, ...(description !== undefined && { description }) };
  });
  events.slice(1).forEach((event, index) => {
    if (Number(event.year) < Number(events[index].year)) throw new TypeError(`events must be in chronological order; ${event.year} comes after ${events[index].year}`);
  });
  const counts = new Map();
  for (const { year } of events) counts.set(year, (counts.get(year) ?? 0) + 1);
  for (const [year, count] of counts) {
    if (count > LIMITS.perYear) throw new TypeError(`at most ${LIMITS.perYear} events may share a year; ${year} has ${count}`);
  }
  return { ...presentationText(value), phases, events };
}

export function render({ title, subtext, phases, events }, { measureText, options }) {
  const layout = layoutEraBands({ phases, events }, measureText, options);
  return {
    body: React.createElement(EraBandsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
