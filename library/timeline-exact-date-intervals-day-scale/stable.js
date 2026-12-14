import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireKnownFields,
  requireList,
  requiredText,
  requiredExactText,
  requireDistinctText,
  calendarDay,
} from "svgdiagram-ai/kit";
import {
  layoutDiagram,
  DiagramBody,
} from "./timeline-exact-date-intervals-day-scale.jsx";
export const id = "timeline-exact-date-intervals-day-scale";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
export const systemInstruction =
  "Show three to seven date-only scheduled intervals on an exact elapsed-calendar-day axis. Supply common start and end in exact YYYY-MM-DD dates from 2000-01-01 through 2100-12-31, spanning one to 366 days, interpreted [start,end) with end exclusive. Every stage has label up to 26 characters and its own exact start and end dates in the same supported range; each interval must have positive duration entirely inside the common axis. Every row is independent, so true overlaps are allowed and preserved. Supply footnote up to 90 characters stating that right boundaries are exclusive. Dates come only from the request; never invent or round them to periods. Suitable for hiring windows, service availability and launch phases. " +
  presentationInstruction("that names the exact-day schedule");
const date = {
    type: "string",
    pattern: "^20(?:[0-9]{2})-[0-9]{2}-[0-9]{2}$|^2100-[0-9]{2}-[0-9]{2}$",
  },
  properties = { label: text(26), start: date, end: date };
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    start: date,
    end: date,
    footnote: text(90),
    stages: {
      type: "array",
      minItems: 3,
      maxItems: 7,
      items: {
        type: "object",
        additionalProperties: false,
        properties,
        required: ["label", "start", "end"],
      },
    },
  },
  required: ["start", "end", "footnote", "stages"],
};
function day(value, field) {
  const text = requiredExactText(value, field, { min: 10, max: 10 });
  if (!new RegExp(date.pattern).test(text))
    throw new TypeError(`${field} must be an exact supported YYYY-MM-DD date`);
  return calendarDay(text, field);
}
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const first = day(value.start, "start"),
    last = day(value.end, "end");
  if (last <= first || last - first > 366)
    throw new TypeError(
      "The common [start,end) window must span one to 366 calendar days",
    );
  const stages = requireList(value.stages, "stages", {
    min: 3,
    max: 7,
    noun: "exact-day intervals",
  }).map((s, i) => {
    requireKnownFields(s, `stages[${i}]`, properties);
    const start = day(s.start, `stages[${i}].start`),
      end = day(s.end, `stages[${i}].end`);
    if (start < first || end > last || end <= start)
      throw new TypeError(
        "Each positive-duration [start,end) interval must lie inside the common date axis",
      );
    return {
      label: requiredText(s.label, `stages[${i}].label`, { max: 26 }),
      start: s.start,
      end: s.end,
    };
  });
  requireDistinctText(
    stages.map((s) => s.label),
    "Interval labels",
  );
  return {
    ...presentationText(value),
    start: value.start,
    end: value.end,
    footnote: requiredText(value.footnote, "footnote", { max: 90 }),
    stages,
  };
}
export function render(parameters, { measureText }) {
  const layout = layoutDiagram(parameters, measureText);
  return {
    body: React.createElement(DiagramBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}
export default { id, systemInstruction, responseSchema, validate, render };
