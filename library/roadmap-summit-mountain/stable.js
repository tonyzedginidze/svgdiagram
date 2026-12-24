import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalTimeLabel, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText, requireKnownFields, requireList,
  requiredIcon, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { SummitMountainBody, layoutSummitMountain } from "./roadmap-summit-mountain.jsx";

export const id = "roadmap-summit-mountain";

const LIMITS = Object.freeze({ milestones: { min: 3, max: 5 }, title: 22, description: 80, date: 14 });

export const systemInstruction = `Show a climb toward a goal as a faceted mountain with a dashed route zigzagging up through ${LIMITS.milestones.min} to ${LIMITS.milestones.max} milestones to a flag on the summit, each milestone called out beside the mountain with its icon, title, description, and optionally its date and progress. Use for product or strategy roadmaps, growth targets, certification or transformation journeys, and any staged ascent where the last milestone is the goal.
Give the milestones from the foot of the mountain to the summit, the last being the goal itself. Each has a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what is reached there, one icon id (a Tabler icon that fits, such as tabler:tent, tabler:binoculars, tabler:mountain, tabler:flag, tabler:rocket, or the thesvg-color logo of a named product), and two optional fields: date and progress. Include date for every milestone only if the request gives all of their dates, copied as written with at most ${LIMITS.date} characters apiece. Otherwise omit all dates. Include progress only when the request supplies the completion percentage of every milestone, preserving each percentage from 0 to 100.
${presentationInstruction("that names the goal")}`;

const milestoneProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
  date: { type: "string", minLength: 1, maxLength: LIMITS.date },
  progress: { type: "number", minimum: 0, maximum: 100, description: "Supplied completion percentage: 45 means 45% done." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    milestones: { type: "array", minItems: LIMITS.milestones.min, maxItems: LIMITS.milestones.max, items: { type: "object", additionalProperties: false, properties: milestoneProperties, required: ["title", "description", "icon"] } },
  },
  required: ["milestones"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validMilestone(milestone, index) {
  const path = `milestones[${index}]`;
  requireKnownFields(milestone, path, milestoneProperties);
  const date = optionalTimeLabel(milestone.date, `${path}.date`, { max: LIMITS.date });
  const progress = milestone.progress === undefined ? undefined : requiredNumber(milestone.progress, `${path}.progress`, { min: 0, max: 100 });
  return {
    title: requiredText(milestone.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(milestone.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(milestone.icon, `${path}.icon`),
    ...(date !== undefined && { date }), ...(progress !== undefined && { progress }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const milestones = requireList(value.milestones, "milestones", { ...LIMITS.milestones, noun: "milestones" }).map(validMilestone);
  requireDistinctText(milestones.map((milestone) => milestone.title), "milestone titles");
  requireAllOrNone(milestones, "date", "Give a date for every milestone or for none");
  requireAllOrNone(milestones, "progress", "Give progress for every milestone or for none");
  return { ...presentationText(value), milestones };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSummitMountain(parameters, measureText, options, localize);
  return { body: React.createElement(SummitMountainBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
