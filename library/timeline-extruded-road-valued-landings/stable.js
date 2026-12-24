import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalTimeLabel, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ExtrudedRoadBody, layoutExtrudedRoad } from "./timeline-extruded-road-valued-landings.jsx";

export const id = "timeline-extruded-road-valued-landings";

const LIMITS = Object.freeze({ milestones: { min: 4, max: 7 }, date: 12, title: 24, description: 64, valueLabel: 32, prefix: 3, suffix: 12 });

export const systemInstruction = `Show ${LIMITS.milestones.min} to ${LIMITS.milestones.max} ordered milestones as landings on one solid road that runs left to right, each landing standing at the height of its value on one shared value scale, so the road dips and climbs exactly as the measure does. Use for the shape of a path through time: a cash J-curve through an investment, a turnaround plan, a satisfaction score recovering after a change, headcount through a restructuring.
Give the milestones in time order, each with a date of 1 to ${LIMITS.date} characters (a year, quarter or month as written, such as FY2024 or Q3 2026), a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what happened or is planned, and a value: one finite number of the same measure, unit and magnitude for every milestone, taken from the request; never invent or estimate a value or a date. Mark planned or forecast milestones as such in their title or description. Landings are evenly spaced, so the spacing shows order only, never elapsed time.
valueLabel (1 to ${LIMITS.valueLabel} characters) names the measure, such as Operating cash flow. Optional prefix up to ${LIMITS.prefix} characters (such as $) and suffix up to ${LIMITS.suffix} characters (such as M, % or points) preserve the supplied unit; omit an unknown unit.
${presentationInstruction("that names the measure and the path it takes")}`;

const milestoneProperties = {
  date: { type: "string", minLength: 1, maxLength: LIMITS.date },
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  value: { type: "number" },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    milestones: {
      type: "array", minItems: LIMITS.milestones.min, maxItems: LIMITS.milestones.max,
      items: { type: "object", additionalProperties: false, properties: milestoneProperties, required: ["date", "title", "description", "value"] },
    },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
  },
  required: ["milestones", "valueLabel"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validMilestone(milestone, index) {
  const path = `milestones[${index}]`;
  requireObject(milestone, path);
  requireKnownFields(milestone, path, milestoneProperties);
  const date = optionalTimeLabel(milestone.date, `${path}.date`, { max: LIMITS.date });
  if (date === undefined) throw new TypeError(`${path}.date is required: give the milestone's year, quarter or month as written`);
  return {
    date,
    title: requiredText(milestone.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(milestone.description, `${path}.description`, { max: LIMITS.description }),
    value: requiredNumber(milestone.value, `${path}.value`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const milestones = requireList(value.milestones, "milestones", { ...LIMITS.milestones, noun: "milestones" }).map(validMilestone);
  requireDistinctText(milestones.map((milestone) => milestone.date), "milestone dates");
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    milestones,
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutExtrudedRoad(parameters, measureText, options, localize);
  return { body: React.createElement(ExtrudedRoadBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
