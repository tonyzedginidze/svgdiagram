import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireIndex, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { CalendarBody, layoutCalendar } from "./calendar-grid-period-columns-slot-rows.jsx";

export const id = "calendar-grid-period-columns-slot-rows";

const LIMITS = Object.freeze({ periods: { min: 2, max: 7 }, slots: { min: 2, max: 12 }, events: { min: 1, max: 20 }, period: 12, slot: 10, label: 32 });

export const systemInstruction = `Show a schedule on a calendar grid: days or other periods across the top, time slots down the side, and each event as a block that fills its slots, such as a week timetable, a conference day plan, a content calendar by week, or a weekly meal plan.
Name the periods across the top in order, two to seven, each 1 to ${LIMITS.period} characters (such as Mon 04/05/26 or Week 3); names within a list must differ. Name the slots down the side in order, two to twelve, each 1 to ${LIMITS.slot} characters (such as 09:00 a.m. or Lunch); names within a list must differ. Give one to twenty events. Each event has a label of 1 to ${LIMITS.label} characters, the zero-based column of its period (the first period is 0), and the zero-based start and end slot it occupies, both included (a one-slot event has the same start and end; the first slot is 0). Events in one period must not overlap; an event that spans several periods is given once per period. Slot rows have equal height: their labels identify supplied categories, not a proportional elapsed-time scale. Never invent dates, times or durations. Place every event where the request puts it, never invent events to fill empty slots, and keep the periods and slots in the order the request gives them.
${presentationInstruction("that names the schedule")}`;

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    periods: { type: "array", minItems: LIMITS.periods.min, maxItems: LIMITS.periods.max, items: text(LIMITS.period) },
    slots: { type: "array", minItems: LIMITS.slots.min, maxItems: LIMITS.slots.max, items: text(LIMITS.slot) },
    events: {
      type: "array",
      minItems: LIMITS.events.min,
      maxItems: LIMITS.events.max,
      items: {
        type: "object",
        properties: {
          label: text(LIMITS.label),
          column: { type: "integer", minimum: 0, maximum: LIMITS.periods.max - 1 },
          start: { type: "integer", minimum: 0, maximum: LIMITS.slots.max - 1 },
          end: { type: "integer", minimum: 0, maximum: LIMITS.slots.max - 1 },
        },
        required: ["label", "column", "start", "end"],
      },
    },
  },
  required: ["periods", "slots", "events"],
};

const CALENDAR_OPTIONS = ["cardShape", "cardFill", "borderWeight", "shadow", "typography", "spacing", "finish", "alignment"];
export const options = {
  ...Object.fromEntries(CALENDAR_OPTIONS.map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validNames(value, field, limits, max) {
  requireList(value, field, { ...limits, noun: field });
  const names = value.map((name, position) => requiredText(name, `${field}[${position}]`, { max }));
  requireDistinctText(names, field);
  return names;
}

export function validate(value) {
  requireObject(value, "parameters");
  const periods = validNames(value.periods, "periods", LIMITS.periods, LIMITS.period), slots = validNames(value.slots, "slots", LIMITS.slots, LIMITS.slot);
  requireList(value.events, "events", { ...LIMITS.events, noun: "events" });
  const events = value.events.map((event, position) => {
    const field = `events[${position}]`;
    requireObject(event, field);
    const valid = {
      label: requiredText(event.label, `${field}.label`, { max: LIMITS.label }),
      column: requireIndex(event.column, `${field}.column`, periods.length),
      start: requireIndex(event.start, `${field}.start`, slots.length),
      end: requireIndex(event.end, `${field}.end`, slots.length),
    };
    if (valid.end < valid.start) throw new TypeError(`${field}.end must not come before its start`);
    return valid;
  });
  events.forEach((event, position) => {
    const clash = events.findIndex((other, otherPosition) => otherPosition < position && other.column === event.column && other.start <= event.end && event.start <= other.end);
    if (clash >= 0) throw new TypeError(`events[${position}] overlaps events[${clash}] in the same period; events in one period must not share a slot`);
  });
  return { ...presentationText(value), periods, slots, events };
}

export function render({ title, subtext, ...schedule }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCalendar(schedule, measureText, options, localize);
  return { body: React.createElement(CalendarBody, { layout }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
