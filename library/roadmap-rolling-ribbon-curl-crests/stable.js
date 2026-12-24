import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalTimeLabel, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { RollingRibbonBody, layoutRollingRibbon } from "./roadmap-rolling-ribbon-curl-crests.jsx";

export const id = "roadmap-rolling-ribbon-curl-crests";

const LIMITS = Object.freeze({ milestones: { min: 3, max: 6 }, date: 16, title: 24, description: 56, valueLabel: 24, prefix: 3, suffix: 12, minShareDivisor: 8 });

export const systemInstruction = `Show ${LIMITS.milestones.min} to ${LIMITS.milestones.max} milestones in order as one solid ribbon rolling forward in waves, one crest per milestone, each crest standing as high above the floor as its milestone's value on one shared scale, the last milestone leveling out into an arrowhead. Use for a product roadmap with revenue targets, a growth plan with customer counts, campaign phases with reach, or a hiring plan with headcount.
Give the milestones in order, each with a date of 1 to ${LIMITS.date} characters as written (such as Q3 2026 or March), a title of 1 to ${LIMITS.title} characters naming the milestone, a description of 1 to ${LIMITS.description} characters saying specifically what it delivers, and its value as a number greater than zero. All values share one unit, and the smallest is at least one eighth of the largest. Milestones are evenly spaced, so the spacing shows order only, never time.
valueLabel (1 to ${LIMITS.valueLabel} characters) names what the values measure, such as ARR target or Active customers; say target or forecast when the values are planned. Optional prefix of 1 to ${LIMITS.prefix} characters is a supplied currency symbol or code; optional suffix of 1 to ${LIMITS.suffix} characters is the supplied unit or magnitude; omit unknown units.
Never invent numbers, amounts or dates: every value and date comes from the request.
${presentationInstruction("that names the plan and what its values measure")}`;

const milestoneProperties = {
  date: { type: "string", minLength: 1, maxLength: LIMITS.date },
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  value: { type: "number", exclusiveMinimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    milestones: {
      type: "array", minItems: LIMITS.milestones.min, maxItems: LIMITS.milestones.max,
      items: { type: "object", additionalProperties: false, properties: milestoneProperties, required: ["date", "title", "description", "value"] },
    },
  },
  required: ["valueLabel", "milestones"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Ribbon", optional: true },
};

function validMilestone(milestone, index) {
  const field = `milestones[${index}]`;
  requireObject(milestone, field);
  requireKnownFields(milestone, field, milestoneProperties);
  const date = optionalTimeLabel(milestone.date, `${field}.date`, { max: LIMITS.date });
  if (date === undefined) throw new TypeError(`${field}.date is required: when the milestone happens, as written`);
  const value = requiredNumber(milestone.value, `${field}.value`);
  if (value <= 0) throw new TypeError(`${field}.value must be greater than zero`);
  return {
    date,
    title: requiredText(milestone.title, `${field}.title`, { max: LIMITS.title }),
    description: requiredText(milestone.description, `${field}.description`, { max: LIMITS.description }),
    value,
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const milestones = requireList(value.milestones, "milestones", { ...LIMITS.milestones, noun: "milestones" }).map(validMilestone);
  requireDistinctText(milestones.map((milestone) => milestone.title), "milestones[].title");
  const values = milestones.map((milestone) => milestone.value);
  if (Math.min(...values) * LIMITS.minShareDivisor < Math.max(...values)) {
    throw new TypeError(`The smallest milestone value must be at least 1/${LIMITS.minShareDivisor} of the largest`);
  }
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
    milestones,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRollingRibbon(parameters, measureText, options, localize);
  return { body: React.createElement(RollingRibbonBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
