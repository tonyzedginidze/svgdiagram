import React from "react";
import {
  DESIGN_STYLE_OPTIONS, TIMELINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, optionalTimeLabel, presentationInstruction, presentationText, requireAllOrNone, requireList,
  requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { MinimalTimelineBody, layoutMinimalTimeline } from "./timeline-horizontal-minimal-markers-text-labels.jsx";

export const id = "timeline-horizontal-minimal-markers-text-labels";

export const systemInstruction = `Show a minimal horizontal timeline: milestones in time order, read left to right, such as a product history, a launch plan, a release schedule, or key dates in a project.
Give three to eight milestones from the earliest to the latest. For each give a title of at most 32 characters, an optional description of at most 64 characters, and an optional date of at most 16 characters. Give each milestone a date only when the request gives the times; never invent dates, numbers, amounts, or percentages, and then give a date for every milestone or for none. Write a date the way people read it, as short as the request allows (2014, Mar 2026, Q3 2025, Week 3, 09:14), never as an ISO timestamp. Make every description specific and informative: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the timeline")}`;

const LIMITS = Object.freeze({ milestones: { min: 3, max: 8 }, title: 32, description: 64, date: 16 });

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    milestones: {
      type: "array",
      minItems: LIMITS.milestones.min,
      maxItems: LIMITS.milestones.max,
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
  required: ["milestones"],
};

export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !["cardFill", "iconShape", "iconSize", "iconPaint", "iconShell"].includes(name))),
  ...TIMELINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validMilestone(milestone, index) {
  const field = `milestones[${index}]`;
  requireObject(milestone, field);
  const description = optionalText(milestone.description, `${field}.description`, { max: LIMITS.description });
  const date = optionalTimeLabel(optionalText(milestone.date, `${field}.date`, { max: LIMITS.date }), `${field}.date`, { max: LIMITS.date });
  return {
    title: requiredText(milestone.title, `${field}.title`, { max: LIMITS.title }),
    ...(description !== undefined && { description }),
    ...(date !== undefined && { date }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.milestones, "milestones", { ...LIMITS.milestones, noun: "milestones" });
  const milestones = value.milestones.map(validMilestone);
  requireAllOrNone(milestones, "date", "Give a date for every milestone or for none");
  return { ...presentationText(value), milestones };
}

export function render({ title, subtext, milestones }, { measureText, options }) {
  const layout = layoutMinimalTimeline(milestones, measureText, options);
  return {
    body: React.createElement(MinimalTimelineBody, { milestones, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
