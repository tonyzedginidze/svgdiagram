import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, calendarDay, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { GroundSpiralBody, layoutGroundSpiral } from "./timeline-ground-spiral-band-milestone-poles.jsx";

export const id = "timeline-ground-spiral-band-milestone-poles";

const LIMITS = Object.freeze({ milestones: { min: 4, max: 8 }, title: 24, description: 72, years: 60 });

export const systemInstruction = `Show ${LIMITS.milestones.min} to ${LIMITS.milestones.max} exactly dated milestones as flagged poles standing on one solid road that spirals outward across the floor, from the first date at the centre to the last in the foreground; each pole stands along the road at the exact share of time elapsed since the first date. Use for something that grew over time: a company history, a product's evolution, a programme expanding, a lab's discoveries.
Give the milestones in strictly chronological order, each with a date as an actual Gregorian date in exact YYYY-MM-DD format, no two on the same day and all within ${LIMITS.years} calendar years, a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what happened. Use only dates the request supplies: never invent, estimate or round a date, and never invent a day for a date known only to the month or year. Mark planned milestones as planned in their title or description.
${presentationInstruction("that names what grew")}`;

const milestoneProperties = {
  date: { type: "string", minLength: 10, maxLength: 10, pattern: "^(?!0000)\\d{4}-\\d{2}-\\d{2}$" },
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    milestones: {
      type: "array", minItems: LIMITS.milestones.min, maxItems: LIMITS.milestones.max,
      items: { type: "object", additionalProperties: false, properties: milestoneProperties, required: ["date", "title", "description"] },
    },
  },
  required: ["milestones"],
};

export const options = {
  ...Object.fromEntries(["colors", "palette", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validMilestone(milestone, index) {
  const path = `milestones[${index}]`;
  requireObject(milestone, path);
  requireKnownFields(milestone, path, milestoneProperties);
  const date = requiredText(milestone.date, `${path}.date`, { min: 10, max: 10 });
  calendarDay(date, `${path}.date`);
  return {
    date,
    title: requiredText(milestone.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(milestone.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const milestones = requireList(value.milestones, "milestones", { ...LIMITS.milestones, noun: "milestones" }).map(validMilestone);
  requireDistinctText(milestones.map((milestone) => milestone.title), "milestones[].title");
  const days = milestones.map(({ date }, index) => calendarDay(date, `milestones[${index}].date`));
  days.slice(1).forEach((day, index) => {
    if (day <= days[index]) throw new TypeError(`milestones must be in strictly chronological order on different days; ${milestones[index + 1].date} does not come after ${milestones[index].date}`);
  });
  const span = Number(milestones.at(-1).date.slice(0, 4)) - Number(milestones[0].date.slice(0, 4)) + 1;
  if (span > LIMITS.years) throw new TypeError(`milestone dates must fall within ${LIMITS.years} calendar years; they span ${span}`);
  return { ...presentationText(value), milestones };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutGroundSpiral(parameters, measureText, options, localize);
  return { body: React.createElement(GroundSpiralBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
