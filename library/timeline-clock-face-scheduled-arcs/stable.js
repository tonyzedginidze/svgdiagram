import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireKnownFields,
  requireList,
  requiredText,
  requiredExactText,
} from "svgdiagram-ai/kit";
import {
  layoutDiagram,
  DiagramBody,
} from "./timeline-clock-face-scheduled-arcs.jsx";
export const id = "timeline-clock-face-scheduled-arcs";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
export const systemInstruction =
  "Show three to six scheduled same-day local intervals on a 24-hour clock face with a matched event ledger. Supply center up to 28 characters and footnote up to 88 characters naming the local scheduling context. Each stage has title up to 24 characters, description up to 48 characters, start in exact HH:MM from 00:00 to 23:59 and end in exact HH:MM from 00:01 to 24:00. End must be later than start; no midnight wrapping. Stages must be supplied chronologically without overlaps; touching boundaries and unallocated gaps are allowed. Angular lengths preserve actual minute durations on a full 1440-minute day; do not invent times or infer attendance, completion or current time. Suitable for meeting agendas, event programs and training days. " +
  presentationInstruction("that names the scheduled day");
const startPattern = "^(?:[01]\\d|2[0-3]):[0-5]\\d$",
  endPattern = "^(?:(?:[01]\\d|2[0-3]):[0-5]\\d|24:00)$";
const properties = {
  title: text(24),
  description: text(48),
  start: { type: "string", pattern: startPattern },
  end: { type: "string", pattern: endPattern },
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: text(28),
    footnote: text(88),
    stages: {
      type: "array",
      minItems: 3,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        properties,
        required: ["title", "description", "start", "end"],
      },
    },
  },
  required: ["center", "footnote", "stages"],
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  let priorEnd = 0;
  const stages = requireList(value.stages, "stages", {
    min: 3,
    max: 6,
    noun: "scheduled intervals",
  }).map((s, i) => {
    requireKnownFields(s, `stages[${i}]`, properties);
    const start = requiredExactText(s.start, `stages[${i}].start`, {
        max: 5,
        min: 5,
      }),
      end = requiredExactText(s.end, `stages[${i}].end`, { max: 5, min: 5 });
    if (
      !new RegExp(startPattern).test(start) ||
      !new RegExp(endPattern).test(end)
    )
      throw new TypeError("Times must use supported same-day HH:MM values");
    const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)),
      a = minutes(start),
      b = minutes(end);
    if (b <= a || a < priorEnd)
      throw new TypeError(
        "Intervals must move forward in the same day, in chronological order without overlap",
      );
    priorEnd = b;
    return {
      title: requiredText(s.title, `stages[${i}].title`, { max: 24 }),
      description: requiredText(s.description, `stages[${i}].description`, {
        max: 48,
      }),
      start,
      end,
    };
  });
  return {
    ...presentationText(value),
    center: requiredText(value.center, "center", { max: 28 }),
    footnote: requiredText(value.footnote, "footnote", { max: 88 }),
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
