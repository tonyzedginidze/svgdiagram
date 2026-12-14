import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, optionalTimeLabel, presentationInstruction, presentationText, requireAllOrNone, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { IconDotTimelineBody, layoutIconDotTimeline } from "./timeline-horizontal-icon-dots-short-labels.jsx";

export const id = "timeline-horizontal-icon-dots-short-labels";

export const systemInstruction = `Show a compact horizontal timeline: three to ten events in time order, read left to right, each named in a few words, such as a release train, a trip itinerary, a customer's first week, an incident log, or a year of launches.
Give the events from the earliest to the latest. For each give a short label of 1 to 24 characters and one icon id of at most 64 characters. Give each event a date of 1 to 12 characters only when the request supplies the time; never invent them, and then give a date for every event or for none. Write a date the way people read it, as short as the request allows (2014, Mar 12, Q3, Day 2, 09:14), never as an ISO timestamp. ${presentationInstruction("that names the timeline")}
Icons: use a Tabler icon that fits the event (such as tabler:rocket, tabler:bug, tabler:plane, tabler:flag, tabler:calendar-event). When an event is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:github-light, thesvg-color:slack, thesvg-color:stripe).`;

const LIMITS = Object.freeze({ events: { min: 3, max: 10 }, label: 24, date: 12 });

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    events: {
      type: "array",
      minItems: LIMITS.events.min,
      maxItems: LIMITS.events.max,
      items: {
        type: "object",
        properties: {
          label: { type: "string", minLength: 1, maxLength: LIMITS.label },
          icon: { type: "string", minLength: 1, maxLength: 64 },
          date: { type: "string", minLength: 1, maxLength: LIMITS.date },
        },
        required: ["label", "icon"],
      },
    },
  },
  required: ["events"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validEvent(event, index) {
  const field = `events[${index}]`;
  requireObject(event, field);
  const date = optionalTimeLabel(optionalText(event.date, `${field}.date`, { max: LIMITS.date }), `${field}.date`, { max: LIMITS.date });
  return {
    label: requiredText(event.label, `${field}.label`, { max: LIMITS.label }),
    icon: requiredIcon(event.icon, `${field}.icon`),
    ...(date !== undefined && { date }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.events, "events", { ...LIMITS.events, noun: "events" });
  const events = value.events.map(validEvent);
  requireAllOrNone(events, "date", "Give a date for every event or for none");
  return { ...presentationText(value), events };
}

export function render({ title, subtext, events }, { measureText, options }) {
  const layout = layoutIconDotTimeline(events, measureText, options);
  return {
    body: React.createElement(IconDotTimelineBody, { events, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
