import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, calendarDay, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { EventSpheresBody, layoutEventSpheres, minimumSphereRadius, sphereRadii } from "./timeline-event-spheres-monthly-stacks.jsx";

export const id = "timeline-event-spheres-monthly-stacks";

const LIMITS = Object.freeze({
  events: [3, 12], groups: [1, 5], months: [2, 12], label: 22, name: 18, monthLabel: 9, valueLabel: 32, totalLabel: 36, prefix: 3, suffix: 12,
});

export const systemInstruction = `Show dated events of different sizes on one time track: each event is a sphere resting on the track at its date, its area proportional to the event's value and its color its group, and under the track one column per month stacks that month's values by group on the same time axis, so the reader sees both the single large events and the months that added up. It suits incidents by customers affected, deals or funding rounds by amount, launches by sign-ups, campaigns by leads, or outages by minutes lost.
Give months, ${LIMITS.months[0]} to ${LIMITS.months[1]} consecutive calendar months in order covering every event, each with start, the month's first day as YYYY-MM-01, and label, the month as the request names it in 1–${LIMITS.monthLabel} characters (Jan, Feb or Jan 2027).
Give groups, ${LIMITS.groups[0]} to ${LIMITS.groups[1]} kinds of event, each with a distinct name of 1–${LIMITS.name} characters; give one group when the events are not classified.
Give events, ${LIMITS.events[0]} to ${LIMITS.events[1]} in date order, each with date as YYYY-MM-DD, label, a short name of the event in 1–${LIMITS.label} characters, group, the exact name of its group, and value, a number above zero in one unit shared by every event; each value must be large enough relative to the largest to draw a visible sphere.
Give valueLabel, 1–${LIMITS.valueLabel} characters saying what one event's value measures (Customers affected), and totalLabel, 1–${LIMITS.totalLabel} characters saying what a month's column adds up (Customers affected per month). Give optional prefix (1–${LIMITS.prefix} characters, a currency marker) and suffix (1–${LIMITS.suffix} characters, a unit or magnitude) only when the request states them.
Monthly totals are derived from the events. Never invent, round or estimate values or dates: every number and date comes from the request.
${presentationInstruction("that names what the events show")}`;

const monthProperties = {
  start: { type: "string", minLength: 10, maxLength: 10, description: "First day of the month, YYYY-MM-01." },
  label: { type: "string", minLength: 1, maxLength: LIMITS.monthLabel },
};
const groupProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
};
const eventProperties = {
  date: { type: "string", minLength: 10, maxLength: 10, description: "YYYY-MM-DD." },
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  group: { type: "string", minLength: 1, maxLength: LIMITS.name, description: "Exact name of the event's group." },
  value: { type: "number", exclusiveMinimum: 0, description: "The event's size, such as 4200 for 4,200 customers affected." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    totalLabel: { type: "string", minLength: 1, maxLength: LIMITS.totalLabel },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    months: {
      type: "array", minItems: LIMITS.months[0], maxItems: LIMITS.months[1], description: "Consecutive calendar months in order.",
      items: { type: "object", additionalProperties: false, properties: monthProperties, required: ["start", "label"] },
    },
    groups: {
      type: "array", minItems: LIMITS.groups[0], maxItems: LIMITS.groups[1], description: "Kinds of event, keyed by color.",
      items: { type: "object", additionalProperties: false, properties: groupProperties, required: ["name"] },
    },
    events: {
      type: "array", minItems: LIMITS.events[0], maxItems: LIMITS.events[1], description: "Dated events in date order.",
      items: { type: "object", additionalProperties: false, properties: eventProperties, required: ["date", "label", "group", "value"] },
    },
  },
  required: ["valueLabel", "totalLabel", "months", "groups", "events"],
};

export const options = { palette: DESIGN_STYLE_OPTIONS.palette };

const monthSerial = (start) => Number(start.slice(0, 4)) * 12 + Number(start.slice(5, 7));

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const months = requireList(value.months, "months", { min: LIMITS.months[0], max: LIMITS.months[1], noun: "months" }).map((month, index) => {
    const path = `months[${index}]`;
    requireObject(month, path);
    requireKnownFields(month, path, monthProperties);
    const start = requiredExactText(month.start, `${path}.start`, { min: 10, max: 10 });
    calendarDay(start, `${path}.start`);
    if (!start.endsWith("-01")) throw new TypeError(`${path}.start must be the month's first day, YYYY-MM-01`);
    return { start, label: requiredText(month.label, `${path}.label`, { max: LIMITS.monthLabel }) };
  });
  months.forEach((month, index) => {
    if (index && monthSerial(month.start) !== monthSerial(months[index - 1].start) + 1) throw new TypeError(`months[${index}] must be the month after months[${index - 1}]; supply consecutive months in order`);
  });
  requireDistinctText(months.map((month) => month.label), "Month labels");

  const groups = requireList(value.groups, "groups", { min: LIMITS.groups[0], max: LIMITS.groups[1], noun: "groups" }).map((group, index) => {
    const path = `groups[${index}]`;
    requireObject(group, path);
    requireKnownFields(group, path, groupProperties);
    return { name: requiredText(group.name, `${path}.name`, { max: LIMITS.name }) };
  });
  requireDistinctText(groups.map((group) => group.name), "Group names");
  const groupNames = new Set(groups.map((group) => group.name));

  const monthKeys = new Set(months.map((month) => month.start.slice(0, 7)));
  const events = requireList(value.events, "events", { min: LIMITS.events[0], max: LIMITS.events[1], noun: "events" }).map((event, index) => {
    const path = `events[${index}]`;
    requireObject(event, path);
    requireKnownFields(event, path, eventProperties);
    const date = requiredExactText(event.date, `${path}.date`, { min: 10, max: 10 });
    calendarDay(date, `${path}.date`);
    if (!monthKeys.has(date.slice(0, 7))) throw new TypeError(`${path}.date ${date} is outside the supplied months`);
    const group = requiredExactText(event.group, `${path}.group`, { max: LIMITS.name });
    if (!groupNames.has(group)) throw new TypeError(`${path}.group "${group}" is not one of the supplied group names`);
    const amount = requiredNumber(event.value, `${path}.value`);
    if (amount <= 0) throw new TypeError(`${path}.value must be a finite number above zero`);
    return { date, label: requiredText(event.label, `${path}.label`, { max: LIMITS.label }), group, value: amount };
  });
  events.forEach((event, index) => {
    if (index && event.date < events[index - 1].date) throw new TypeError(`events[${index}] is dated before events[${index - 1}]; supply events in date order`);
  });
  const tooSmall = sphereRadii(events.map((event) => event.value)).findIndex((radius) => radius < minimumSphereRadius);
  if (tooSmall >= 0) throw new TypeError(`events[${tooSmall}].value is too small relative to the largest value to draw a visible sphere`);

  const fields = {};
  for (const key of ["prefix", "suffix"]) {
    const text = optionalText(value[key], key, { max: LIMITS[key] });
    if (text !== undefined) fields[key] = text;
  }
  return {
    ...presentationText(value),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    totalLabel: requiredText(value.totalLabel, "totalLabel", { max: LIMITS.totalLabel }),
    ...fields, months, groups, events,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutEventSpheres(parameters, measureText, localize);
  return {
    body: React.createElement(EventSpheresBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
