import React from "react";
import {
  DESIGN_STYLE_OPTIONS, TIMELINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalPresentationText, optionalTimeLabel, presentationInstruction, presentationText, requireAllOrNone, requireList,
  requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { TimelineBody, layoutTimeline } from "./timeline-zigzag-icon-cards.jsx";

export const id = "timeline-zigzag-icon-cards";

export const systemInstruction = `Show a timeline: milestones or phases in time order, such as a project rollout, a product launch, a company history, an incident timeline, or a quarterly roadmap.
Give three to eight milestones from the earliest to the latest. For each give a short title of a few words, a one-sentence description (for every milestone or for none), and one icon id. Give each milestone a date (a short time label such as Q1 2026, Mar 12, 2019, Week 3, or 09:14) only when the request gives the times or they follow from it; never invent them, and then give a date for every milestone or for none. Make every description specific and informative: use the facts the request gives and your own knowledge to fill in what it leaves out, but never invent numbers or amounts. ${presentationInstruction("that names the timeline")}
Icons: use a Tabler icon that fits the milestone (such as tabler:search, tabler:rocket, tabler:shield-check, tabler:flag, tabler:calendar-event). When a milestone is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:github-light, thesvg-color:slack, thesvg-color:stripe).`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    milestones: {
      type: "array",
      minItems: 3,
      maxItems: 8,
      items: {
        type: "object",
        properties: {
          title: { type: "string", maxLength: 40 },
          description: { type: "string", maxLength: 80 },
          icon: { type: "string", maxLength: 64 },
          date: { type: "string", maxLength: 16 },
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
  colors: { type: "choice", choices: ["accent", "palette"], label: "Colors", default: "accent" },
};

function validMilestone(milestone, index) {
  const field = `milestones[${index}]`;
  requireObject(milestone, field);
  const description = optionalPresentationText(milestone.description, `${field}.description`, { max: 80 });
  const date = optionalTimeLabel(milestone.date, `${field}.date`, { max: 16 });
  return {
    title: requiredText(milestone.title, `${field}.title`, { max: 40 }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(milestone.icon, `${field}.icon`),
    ...(date !== undefined && { date }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.milestones, "milestones", { min: 3, max: 8, noun: "milestones" });
  const milestones = value.milestones.map(validMilestone);
  requireAllOrNone(milestones, "description", "Give a description for every milestone or for none");
  requireAllOrNone(milestones, "date", "Give a date for every milestone or for none");
  return { ...presentationText(value), milestones };
}

export function render({ title, subtext, milestones }, { measureText, options }) {
  const layout = layoutTimeline(milestones, measureText, options);
  return {
    body: React.createElement(TimelineBody, { milestones, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
