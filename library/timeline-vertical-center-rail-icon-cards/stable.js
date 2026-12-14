import React from "react";
import {
  DESIGN_STYLE_OPTIONS, TIMELINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, optionalTimeLabel, presentationInstruction, presentationText, requireAllOrNone, requireList,
  requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { CenterRailTimelineBody, layoutCenterRailTimeline } from "./timeline-vertical-center-rail-icon-cards.jsx";

export const id = "timeline-vertical-center-rail-icon-cards";

export const systemInstruction = `Show a vertical timeline: milestones or phases in time order, read from top to bottom, such as a project rollout, a product launch, a company history, a migration plan, or a hiring process.
Give three to eight milestones from the earliest to the latest. For each give a title up to 40 characters, an optional description up to 90 characters, and one supported icon id. Give each milestone a date up to 20 characters only when the request gives the times; never invent them, and then give a date for every milestone or for none. Write a date the way people read it, as short as the request allows (2014, Mar 2026, Q3 2025, Week 3, 09:14), never as an ISO timestamp. Make every description specific and informative: use the facts the request gives and your own knowledge to fill in what it leaves out, but never invent amounts, percentages, dates, or other quantities. ${presentationInstruction("that names the timeline")}
Icons: use a Tabler icon that fits the milestone (such as tabler:search, tabler:rocket, tabler:shield-check, tabler:flag, tabler:calendar-event). When a milestone is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:github-light, thesvg-color:slack, thesvg-color:stripe).`;

const LIMITS = Object.freeze({ milestones: { min: 3, max: 8 }, title: 40, description: 90, date: 20 });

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
          icon: { type: "string", maxLength: 64 },
          date: { type: "string", maxLength: LIMITS.date },
        },
        required: ["title", "icon"],
      },
    },
  },
  required: ["milestones"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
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
    icon: requiredIcon(milestone.icon, `${field}.icon`),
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
  const layout = layoutCenterRailTimeline(milestones, measureText, options);
  return {
    body: React.createElement(CenterRailTimelineBody, { milestones, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
