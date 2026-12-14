import React from "react";
import { requiredExactText } from "svgdiagram-ai/kit";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requiredText,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import {
  Body,
  layoutDiagram,
} from "./timeline-year-half-rings-month-owned-events.jsx";
export const id = "timeline-year-half-rings-month-owned-events";
export const systemInstruction =
  "Show two or three chronological Gregorian years as rings, each with year as exact four digits from 0001 to 9999. Supply exactly twelve months in January-to-December order, each with exact id 01 through 12 and a display name up to 8 characters. Supply zero to nine events, each with exact date YYYY-MM within the supplied years and label up to 24 characters. At most four events belong to one year and two to one year/month. Preserve every actual year and month; never invent dates or events. Shared month positions compare year-owned milestones, not proportional elapsed days, durations or quantitative ring areas." +
  " " +
  presentationInstruction("that names the subject");
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    rings: {
      type: "array",
      minItems: 2,
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          year: {
            type: "string",
            minLength: 1,
            maxLength: 4,
            pattern: "^(?!0000)\\d{4}$",
          },
        },
        required: ["year"],
      },
    },
    months: {
      type: "array",
      minItems: 12,
      maxItems: 12,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          id: {
            type: "string",
            minLength: 1,
            maxLength: 2,
            pattern: "^(0[1-9]|1[0-2])$",
          },
          name: { type: "string", minLength: 1, maxLength: 8 },
        },
        required: ["id", "name"],
      },
    },
    events: {
      type: "array",
      minItems: 0,
      maxItems: 9,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          date: {
            type: "string",
            minLength: 1,
            maxLength: 7,
            pattern: "^(?!0000)\\d{4}-(0[1-9]|1[0-2])$",
          },
          label: { type: "string", minLength: 1, maxLength: 24 },
        },
        required: ["date", "label"],
      },
    },
  },
  required: ["rings", "months", "events"],
};
responseSchema.properties = {
  ...STABLE_RESPONSE_PROPERTIES,
  ...responseSchema.properties,
};
export const options = {
  ...Object.fromEntries(
    ["typography", "spacing", "colors", "palette"].map((key) => [
      key,
      DESIGN_STYLE_OPTIONS[key],
    ]),
  ),
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rings = requireList(value.rings, "rings", {
    min: 2,
    max: 3,
    noun: "years",
  }).map((v, i) => {
    requireKnownFields(v, `rings[${i}]`, { year: true });
    const year = requiredExactText(v.year, `rings[${i}].year`, {
      min: 4,
      max: 4,
    });
    if (!/^(?!0000)\d{4}$/.test(year))
      throw new TypeError("Every year must be four Gregorian year digits");
    return { year };
  });
  if (rings.some((v, i) => i && Number(v.year) <= Number(rings[i - 1].year)))
    throw new TypeError(
      "Year rings must be distinct and chronologically increasing",
    );
  const months = requireList(value.months, "months", {
    min: 12,
    max: 12,
    noun: "months",
  }).map((v, i) => {
    requireKnownFields(v, `months[${i}]`, { id: true, name: true });
    const id = requiredExactText(v.id, `months[${i}].id`, { min: 2, max: 2 });
    if (id !== String(i + 1).padStart(2, "0"))
      throw new TypeError(
        "Month ids must be exactly 01 through 12 in chronological order",
      );
    return { id, name: requiredText(v.name, `months[${i}].name`, { max: 8 }) };
  });
  requireDistinctText(
    months.map((v) => v.name),
    "month names",
  );
  const years = new Set(rings.map((v) => v.year));
  const events = requireList(value.events, "events", {
    min: 0,
    max: 9,
    noun: "events",
  }).map((v, i) => {
    requireKnownFields(v, `events[${i}]`, { date: true, label: true });
    const date = requiredExactText(v.date, `events[${i}].date`, {
      min: 7,
      max: 7,
    });
    if (
      !/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(date) ||
      !years.has(date.slice(0, 4))
    )
      throw new TypeError(
        `events[${i}].date must be an exact Gregorian month in a supplied year`,
      );
    return {
      date,
      label: requiredText(v.label, `events[${i}].label`, { max: 24 }),
    };
  });
  for (const ring of rings)
    if (events.filter((e) => e.date.startsWith(ring.year + "-")).length > 4)
      throw new TypeError("A year may own at most four events");
  for (const event of events)
    if (events.filter((e) => e.date === event.date).length > 2)
      throw new TypeError("A year/month may own at most two events");
  return { ...presentationText(value), rings, months, events };
}
export function render(parameters, { measureText, options }) {
  const layout = layoutDiagram(parameters, measureText, options);
  return {
    body: React.createElement(Body, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}
export default {
  id,
  systemInstruction,
  responseSchema,
  options,
  validate,
  render,
};
