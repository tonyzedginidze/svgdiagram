import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalTimeLabel, presentationInstruction, presentationText, requireDistinctText, requireKnownFields,
  requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { ThreadedPillarBody, layoutThreadedPillar } from "./timeline-threaded-pillar-sleeves.jsx";

export const id = "timeline-threaded-pillar-sleeves";

const LIMITS = Object.freeze({ milestones: { min: 3, max: 7 }, date: 10, title: 28, description: 80 });

export const systemInstruction = `Show ${LIMITS.milestones.min} to ${LIMITS.milestones.max} dated milestones as square sleeve blocks threaded on one vertical post, the earliest at the bottom and the latest at the top, each sleeve carrying its date on its front face and a dashed leader to a callout card with its title and description; the cards alternate between two columns. Use for company histories, product roadmaps by release, programme phases, funding histories or any sequence of milestones that build on each other.
Give the milestones in time order from earliest to latest, each with a date of 1 to ${LIMITS.date} characters written the way people read it, as short as the request allows (2021, Q2 2023, Mar 2025), never a timestamp; a title of 1 to ${LIMITS.title} characters; and a description of 1 to ${LIMITS.description} characters saying specifically what happened or will be delivered, using the request's facts and your own knowledge. Dates come only from the request; never invent dates, numbers or amounts. Equal sleeves and gaps show order only, never duration or elapsed time.
${presentationInstruction("that names the history or roadmap")}`;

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
    milestones: {
      type: "array",
      minItems: LIMITS.milestones.min,
      maxItems: LIMITS.milestones.max,
      items: { type: "object", additionalProperties: false, properties: milestoneProperties, required: ["date", "title", "description"] },
    },
  },
  required: ["milestones"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

function validMilestone(milestone, index) {
  const path = `milestones[${index}]`;
  requireObject(milestone, path);
  requireKnownFields(milestone, path, milestoneProperties);
  return {
    date: optionalTimeLabel(requiredText(milestone.date, `${path}.date`, { max: LIMITS.date }), `${path}.date`, { max: LIMITS.date }),
    title: requiredText(milestone.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(milestone.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const milestones = requireList(value.milestones, "milestones", { ...LIMITS.milestones, noun: "milestones" }).map(validMilestone);
  requireDistinctText(milestones.map((milestone) => milestone.title), "milestone titles");
  return { ...presentationText(value), milestones };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutThreadedPillar(parameters, measureText, localize);
  return {
    body: React.createElement(ThreadedPillarBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
