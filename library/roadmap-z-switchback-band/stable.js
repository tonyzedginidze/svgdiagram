import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalTimeLabel, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { ZSwitchbackBandBody, layoutZSwitchbackBand } from "./roadmap-z-switchback-band.jsx";

export const id = "roadmap-z-switchback-band";

const LIMITS = Object.freeze({ milestones: { min: 5, max: 9 }, date: 16, title: 26, description: 64 });

export const systemInstruction =
  `Show ${LIMITS.milestones.min} to ${LIMITS.milestones.max} milestones along one road that winds in a Z toward the viewer: a far run, a slanted run back and a near run, cut into equal colored phases, each milestone starting the next phase at a seam with its date, title and note on a leader beside the road. ` +
  "Suits product roadmaps, transformation and migration programmes, multi-year strategies, expansion or hiring plans and learning or certification paths, where dated milestones follow one another along one plan. " +
  "Give the milestones in time order from the earliest. " +
  `Each milestone has a date of 1 to ${LIMITS.date} characters as a readable label (such as Q1 2027, Mar 2027 or Week 6), a title of 1 to ${LIMITS.title} characters, and a description of 1 to ${LIMITS.description} characters saying specifically what is delivered or decided then. ` +
  "Dates come only from the request; never invent them. Phases are equal in length and show order only, never elapsed time. Use the request's facts and your own knowledge to make the descriptions specific. " +
  presentationInstruction("that names the plan");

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

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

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
  return { ...presentationText(value), milestones };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutZSwitchbackBand(parameters, measureText, options, localize);
  return {
    body: React.createElement(ZSwitchbackBandBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
