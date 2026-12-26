import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  calendarDate,
  calendarDay,
  presentationInstruction,
  presentationText,
  requireDistinctIdentifiers,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredExactText,
  requiredText,
} from "svgdiagram-ai/kit";
import {
  FortnightBody,
  layoutFortnight,
} from "./timeline-isometric-fortnight-calendar-marked-date-tiles.jsx";

export const id = "timeline-isometric-fortnight-calendar-marked-date-tiles";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const date = {
  type: "string",
  minLength: 10,
  maxLength: 10,
  pattern: "^(?!0000)\\d{4}-\\d{2}-\\d{2}$",
};
const eventProperties = { date, title: text(24) };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    start: date,
    weekdays: { type: "array", minItems: 7, maxItems: 7, items: text(9) },
    events: {
      type: "array",
      minItems: 1,
      maxItems: 4,
      items: {
        type: "object",
        additionalProperties: false,
        properties: eventProperties,
        required: ["date", "title"],
      },
    },
  },
  required: ["start", "weekdays", "events"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish,
  accent: { type: "color", label: "Calendar dates and milestones", optional: true },
};

export const systemInstruction = `Show a familiar seven-column, two-week calendar with fourteen actual dates and one to four named milestone days. Suitable for campaign releases, training programmes and office moves. start is an explicitly supplied real Monday in exact date-only YYYY-MM-DD form, years 0001 to 9999; the frame is that Monday through the following Sunday thirteen days later. Never snap another start date to Monday, shift an event or infer a different week start. weekdays contains seven distinct supplied display names up to nine characters in Monday-to-Sunday order. events contains one to four actual milestone records with distinct real date-only dates inside the frame, at most two in either week, and title up to 24 characters. Preserve every event and source order, including weekends. All fourteen dates remain visible, including days without a supplied event. Equal markers show date ownership, not quantity, duration or progress. Do not invent events, quantities or times. Identify illustrative schedules in subtext. ${presentationInstruction("that names the fortnight schedule")}`;

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const start = requiredExactText(value.start, "start", { min: 10, max: 10 });
  const first = calendarDay(start, "start");
  if (new Date(`${calendarDate(first)}T00:00:00Z`).getUTCDay() !== 1) {
    throw new TypeError("start must be an explicitly supplied Monday; dates are never snapped");
  }
  calendarDay(calendarDate(first + 13), "the final calendar date");
  const weekdays = requireList(value.weekdays, "weekdays", {
    min: 7,
    max: 7,
    noun: "Monday-first weekday names",
  }).map((name, index) => requiredText(name, `weekdays[${index}]`, { max: 9 }));
  requireDistinctText(weekdays, "Weekday names");

  const events = requireList(value.events, "events", {
    min: 1,
    max: 4,
    noun: "dated milestones",
  }).map((event, index) => {
    const field = `events[${index}]`;
    requireKnownFields(event, field, eventProperties);
    const date = requiredExactText(event.date, `${field}.date`, { min: 10, max: 10 });
    const day = calendarDay(date, `${field}.date`);
    if (day < first || day > first + 13) {
      throw new TypeError(`${field}.date must belong to the supplied fourteen-day frame`);
    }
    return { date, title: requiredText(event.title, `${field}.title`, { max: 24 }) };
  });
  requireDistinctIdentifiers(events.map(({ date }) => date), "Milestone dates");
  for (const week of [0, 1]) {
    const owned = events.filter(({ date }) => Math.floor((calendarDay(date, "event date") - first) / 7) === week);
    requireList(owned, `events in week ${week + 1}`, { min: 0, max: 2, noun: "milestones" });
  }
  return { ...presentationText(value), start, weekdays, events };
}

export function render(parameters, { measureText, options, theme }) {
  const layout = layoutFortnight(parameters, measureText, options);
  return {
    body: React.createElement(FortnightBody, {
      layout,
      accent: options.accent ?? theme.colors.accent,
    }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
