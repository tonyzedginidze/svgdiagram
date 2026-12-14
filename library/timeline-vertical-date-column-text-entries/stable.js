import React from "react";
import {
  DESIGN_STYLE_OPTIONS, TIMELINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, optionalTimeLabel, presentationInstruction, presentationText, requireAllOrNone, requireList,
  requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { DateColumnTimelineBody, layoutDateColumnTimeline } from "./timeline-vertical-date-column-text-entries.jsx";

export const id = "timeline-vertical-date-column-text-entries";

export const systemInstruction = `Show a vertical timeline: events or milestones in time order, read from top to bottom, such as a changelog, a company history, an incident log, a project schedule, or a career path.
Give three to eight entries from the earliest to the latest. For each give a title up to 48 characters and an optional description up to 120 characters. Give each entry a date up to 20 characters only when the request gives the times; never invent them, and then give a date for every entry or for none. Write a date the way people read it, as short as the request allows (2014, Mar 2026, 12 May 2019, Q3 2025, Day 2, 14:05), never as an ISO timestamp. Make every description specific and informative: use the facts the request gives and your own knowledge to fill in what it leaves out, but never invent amounts, percentages, dates, or other quantities. ${presentationInstruction("that names the timeline")}`;

const LIMITS = Object.freeze({ entries: { min: 3, max: 8 }, title: 48, description: 120, date: 20 });

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    entries: {
      type: "array",
      minItems: LIMITS.entries.min,
      maxItems: LIMITS.entries.max,
      items: {
        type: "object",
        properties: {
          title: { type: "string", maxLength: LIMITS.title },
          description: { type: "string", maxLength: LIMITS.description },
          date: { type: "string", maxLength: LIMITS.date },
        },
        required: ["title"],
      },
    },
  },
  required: ["entries"],
};

export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => name !== "cardFill" && !name.startsWith("icon"))),
  ...TIMELINE_STYLE_OPTIONS,
  alignment: { ...DESIGN_STYLE_OPTIONS.alignment, default: "start" },
  accent: { type: "color", label: "Accent", optional: true },
};

function validEntry(entry, index) {
  const field = `entries[${index}]`;
  requireObject(entry, field);
  const description = optionalText(entry.description, `${field}.description`, { max: LIMITS.description });
  const date = optionalTimeLabel(optionalText(entry.date, `${field}.date`, { max: LIMITS.date }), `${field}.date`, { max: LIMITS.date });
  return {
    title: requiredText(entry.title, `${field}.title`, { max: LIMITS.title }),
    ...(description !== undefined && { description }),
    ...(date !== undefined && { date }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.entries, "entries", { ...LIMITS.entries, noun: "entries" });
  const entries = value.entries.map(validEntry);
  requireAllOrNone(entries, "date", "Give a date for every entry or for none");
  return { ...presentationText(value), entries };
}

export function render({ title, subtext, entries }, { measureText, options }) {
  const layout = layoutDateColumnTimeline(entries, measureText, options);
  return {
    body: React.createElement(DateColumnTimelineBody, { entries, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
