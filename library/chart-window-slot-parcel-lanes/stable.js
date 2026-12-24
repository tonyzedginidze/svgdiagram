import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requireObject,
  requireDistinctText,
  requiredText,
} from "svgdiagram-ai/kit";
import { ARRIVAL_SPACING, WindowSlotLanesBody, clockMinute, clockSpan, layoutWindowSlotLanes } from "./chart-window-slot-parcel-lanes.jsx";

export const id = "chart-window-slot-parcel-lanes";

const LIMITS = Object.freeze({ routes: { min: 3, max: 6 }, arrivals: { min: 1, max: 8 }, name: 20, spanHours: 12 });
const CLOCK_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export const systemInstruction =
  `Show timed arrivals against a promised window for ${LIMITS.routes.min}–${LIMITS.routes.max} lanes on one same-day clock, drawn as projected lane plates where a glass slot spans each lane's window and one solid parcel stands at each arrival time. ` +
  "Suits deliveries per route against customer windows, field-service visits against booked slots, inbound trucks against dock appointments and patient or shuttle arrivals against scheduled bands. The renderer classifies every arrival as early, in window (window edges included) or late and derives each lane's in-window share and the overall total; do not supply shares or counts. " +
  `Give routes in the request's order, each with a distinct name of 1–${LIMITS.name} characters, start and end: the promised window's opening and closing time, and arrivals: ${LIMITS.arrivals.min}–${LIMITS.arrivals.max} arrival times. ` +
  `Every time is a 24-hour local time written HH:MM, such as 09:40, on the same day; end is later than start. All windows and arrivals together fit within ${LIMITS.spanHours} whole hours, and one lane has at most three arrivals within any ${ARRIVAL_SPACING} minutes. ` +
  "Use only times the request supplies; never invent, round, merge or drop arrivals or windows. " +
  presentationInstruction("that names the deliveries or arrivals");

const clockTime = (description) => ({ type: "string", pattern: CLOCK_TIME.source, description });

const routeProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  start: clockTime("Opening time of the promised window, 24-hour HH:MM."),
  end: clockTime("Closing time of the promised window, 24-hour HH:MM, later than start."),
  arrivals: { type: "array", minItems: LIMITS.arrivals.min, maxItems: LIMITS.arrivals.max, items: clockTime("Supplied arrival time, 24-hour HH:MM.") },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    routes: {
      type: "array",
      minItems: LIMITS.routes.min,
      maxItems: LIMITS.routes.max,
      items: { type: "object", additionalProperties: false, properties: routeProperties, required: ["name", "start", "end", "arrivals"] },
    },
  },
  required: ["routes"],
};

export const options = {
  accent: { type: "color", label: "Window glass", optional: true },
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function requiredClock(value, field) {
  if (typeof value !== "string" || !CLOCK_TIME.test(value)) throw new TypeError(`${field} must be a 24-hour time written HH:MM, such as 09:40`);
  return value;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const routes = requireList(value.routes, "routes", { ...LIMITS.routes, noun: "routes" }).map((route, index) => {
    const field = `routes[${index}]`;
    requireObject(route, field);
    requireKnownFields(route, field, routeProperties);
    const name = requiredText(route.name, `${field}.name`, { max: LIMITS.name });
    const start = requiredClock(route.start, `${field}.start`), end = requiredClock(route.end, `${field}.end`);
    if (clockMinute(end) <= clockMinute(start)) throw new TypeError(`${field}.end must be later than its start on the same day`);
    const arrivals = requireList(route.arrivals, `${field}.arrivals`, { ...LIMITS.arrivals, noun: "arrival times" }).map((time, at) => requiredClock(time, `${field}.arrivals[${at}]`));
    const sorted = arrivals.map(clockMinute).sort((a, b) => a - b);
    sorted.slice(3).forEach((minute, at) => {
      if (minute - sorted[at] < ARRIVAL_SPACING) throw new TypeError(`${field}.arrivals holds four arrivals within ${ARRIVAL_SPACING} minutes; the lane draws at most three side by side`);
    });
    return { name, start, end, arrivals };
  });
  requireDistinctText(routes.map((route) => route.name), "route names");
  const span = clockSpan(routes);
  if (span.end - span.start > LIMITS.spanHours * 60) throw new TypeError(`All windows and arrivals must fit within ${LIMITS.spanHours} whole hours of one day`);
  return { ...presentationText(value), routes };
}

export function render({ title, subtext, routes }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutWindowSlotLanes({ routes }, measureText, options, localize);
  return { body: React.createElement(WindowSlotLanesBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
