import React from "react";
import {
  DESIGN_STYLE_OPTIONS, TIMELINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, optionalTimeLabel, presentationInstruction, presentationText, requireAllOrNone, requireList,
  requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { WindingPathBody, layoutWindingPath } from "./roadmap-winding-path-alternating-labels.jsx";

export const id = "roadmap-winding-path-alternating-labels";

export const systemInstruction = `Show a roadmap as a winding road: three to seven milestones on the way to a goal, read left to right, such as a product's path to launch, a company's growth plan, a learning path, or a customer's journey to adoption.
Give the milestones in order. For each give a title up to 32 characters, an optional description up to 72 characters, and an optional date up to 16 characters. Give each milestone a date only when the request gives the times; never invent dates, quantities, amounts or percentages, and then give a date for every milestone or for none. Write a date the way people read it, as short as the request allows (2027, Q3 2026, Month 2, Week 6), never as an ISO timestamp. Make every description specific and informative: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the roadmap")}`;

const LIMITS = Object.freeze({ milestones: { min: 3, max: 7 }, title: 32, description: 72, date: 16 });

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
  lineStyle: { ...TIMELINE_STYLE_OPTIONS.lineStyle, default: "dashed" },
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
  const layout = layoutWindingPath(milestones, measureText, options);
  return {
    body: React.createElement(WindingPathBody, { milestones, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
