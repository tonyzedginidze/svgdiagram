import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalTimeLabel, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { ChevronRoadBody, layoutChevronRoad } from "./roadmap-receding-chevron-road.jsx";

export const id = "roadmap-receding-chevron-road";

const LIMITS = Object.freeze({ milestones: { min: 3, max: 6 }, goal: 28, date: 16, title: 28, description: 90 });

export const systemInstruction =
  `Show ${LIMITS.milestones.min} to ${LIMITS.milestones.max} milestones as chevron plates laid along a road that recedes in perspective toward a destination badge, the soonest milestone nearest the viewer, each plate's date, title and note standing beside the road on a vertical leader. ` +
  "Suits product launch roadmaps, company growth plans toward profitability, programme rollouts, migration plans, certification paths and personal or team goals, where dated steps lead to one destination. " +
  "Give the milestones in time order from the soonest. " +
  `Each milestone has a date of 1 to ${LIMITS.date} characters as a readable label (such as Q1 2027, Mar 2027 or Week 6), a title of 1 to ${LIMITS.title} characters, and a description of 1 to ${LIMITS.description} characters saying specifically what is delivered or decided then. ` +
  `Give goal, 1 to ${LIMITS.goal} characters, naming the destination the road leads to (such as General availability or Profitability), and icon, a Tabler icon for it (such as tabler:flag, tabler:rocket, tabler:trophy or tabler:target) or the thesvg-color logo (its -light variant when it has one) for a named product, company or technology. ` +
  "Dates come only from the request; never invent them. Plates are evenly spaced and show order only, never elapsed time. Use the request's facts and your own knowledge to make the descriptions specific. " +
  presentationInstruction("that names the plan or its destination");

const milestoneProperties = {
  date: { type: "string", minLength: 1, maxLength: LIMITS.date },
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    goal: { type: "string", minLength: 1, maxLength: LIMITS.goal },
    icon: { type: "string", minLength: 1, maxLength: 64 },
    milestones: {
      type: "array",
      minItems: LIMITS.milestones.min,
      maxItems: LIMITS.milestones.max,
      items: { type: "object", additionalProperties: false, properties: milestoneProperties, required: ["date", "title", "description"] },
    },
  },
  required: ["goal", "icon", "milestones"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validMilestone(milestone, index) {
  const path = `milestones[${index}]`;
  requireObject(milestone, path);
  requireKnownFields(milestone, path, milestoneProperties);
  const date = optionalTimeLabel(milestone.date, `${path}.date`, { max: LIMITS.date });
  if (date === undefined) throw new TypeError(`${path}.date is required: a readable label such as Q1 2027`);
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
  requireDistinctText(milestones.map((milestone) => milestone.title), "milestone titles");
  return {
    ...presentationText(value),
    goal: requiredText(value.goal, "goal", { max: LIMITS.goal }),
    icon: requiredIcon(value.icon, "icon"),
    milestones,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutChevronRoad(parameters, measureText, options, localize);
  return {
    body: React.createElement(ChevronRoadBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
