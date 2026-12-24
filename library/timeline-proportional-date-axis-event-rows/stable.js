import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireObject,
  requiredText,
  requireList,
  requireDistinctText,
  PLOT_STYLE_OPTIONS,
  optionalText,
  calendarDay,
} from "svgdiagram-ai/kit";
import {
  layoutDateTimeline,
  DateTimelineBody,
} from "./timeline-proportional-date-axis-event-rows.jsx";
export const id = "timeline-proportional-date-axis-event-rows";
export const systemInstruction = `Show one to eight distinct dated event titles of 1–28 characters, date as an actual Gregorian calendar date in exact YYYY-MM-DD format with year 0001–9999, and independently optional description of 1–48. Preserve date-only precision, wording and supplied row order. Horizontal positions represent elapsed calendar days on one common domain from earliest to latest supplied date. Coincident dates align exactly; a single date uses one centered position. Do not invent dates for undated work or infer time of day, duration, continuous progress or evenly spaced events. Never invent source numbers, dates, assignments or relationships. ${presentationInstruction("that names the supplied subject")}`;
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    milestones: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: {
            type: "string",
            minLength: 1,
            maxLength: 28,
          },
          date: {
            type: "string",
            minLength: 10,
            maxLength: 10,
            pattern: "^(?!0000)\\d{4}-\\d{2}-\\d{2}$",
          },
          description: {
            type: "string",
            minLength: 1,
            maxLength: 48,
          },
        },
        required: ["title", "date"],
      },
      minItems: 1,
      maxItems: 8,
    },
  },
  required: ["milestones"],
};
export const options = {
  ...PLOT_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(v) {
  requireObject(v, "parameters");
  requireList(v.milestones, "milestones", { min: 1, max: 8, noun: "events" });
  const milestones = v.milestones.map((m, i) => {
    requireObject(m, `milestones[${i}]`);
    const date = requiredText(m.date, `milestones[${i}].date`, {
      min: 10,
      max: 10,
    });
    calendarDay(date, `milestones[${i}].date`);
    const description = optionalText(
      m.description,
      `milestones[${i}].description`,
      { max: 48 },
    );
    return {
      title: requiredText(m.title, `milestones[${i}].title`, { max: 28 }),
      date,
      ...(description !== undefined && { description }),
    };
  });
  requireDistinctText(
    milestones.map((m) => m.title),
    "milestones[].title",
  );
  return { ...presentationText(v), milestones };
}
export function render({ title, subtext, ...v }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDateTimeline(v, measureText, options, localize);
  return {
    body: React.createElement(DateTimelineBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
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
