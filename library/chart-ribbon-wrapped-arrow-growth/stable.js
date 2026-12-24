import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireAllOrNone,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { WrappedArrowBody, layoutWrappedArrow } from "./chart-ribbon-wrapped-arrow-growth.jsx";

export const id = "chart-ribbon-wrapped-arrow-growth";

// The smallest value keeps at least 1 / minShareDivisor of the largest, so its turn still clears the shaft at scale.
const LIMITS = Object.freeze({ milestones: { min: 3, max: 6 }, title: 24, description: 56, prefix: 3, suffix: 12, minShareDivisor: 8 });

export const systemInstruction =
  "Show one measure at three to six successive milestones as a ribbon wrapped around a long arrow, one turn per milestone, each turn rising above and below the arrow's center line exactly as far as its milestone's value on one shared scale, the value printed on the turn's front band; for revenue or users at funding rounds, customers at each launch, output at each plant expansion or members at each programme stage. " +
  `Give the milestones in order, each with a title of 1–${LIMITS.title} characters naming the milestone (such as "Series A" or "2024"), its supplied value as a number greater than zero, and an optional description of 1–${LIMITS.description} characters for every milestone or none. ` +
  `All values share one unit, and the smallest is at least one eighth of the largest. Optional prefix of 1–${LIMITS.prefix} characters is a supplied currency symbol or code; optional suffix of 1–${LIMITS.suffix} characters is the supplied unit or magnitude; omit unknown units. ` +
  "Never invent numbers, amounts or dates: every value comes from the request. " +
  presentationInstruction("that names the measure");

const milestoneProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  value: { type: "number", exclusiveMinimum: 0 },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    milestones: {
      type: "array",
      minItems: LIMITS.milestones.min,
      maxItems: LIMITS.milestones.max,
      items: { type: "object", additionalProperties: false, properties: milestoneProperties, required: ["title", "value"] },
    },
  },
  required: ["milestones"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Ribbon", optional: true },
};

function validMilestone(milestone, index) {
  const field = `milestones[${index}]`;
  requireObject(milestone, field);
  requireKnownFields(milestone, field, milestoneProperties);
  const description = optionalText(milestone.description, `${field}.description`, { max: LIMITS.description });
  const value = requiredNumber(milestone.value, `${field}.value`);
  if (value <= 0) throw new TypeError(`${field}.value must be greater than zero`);
  return {
    title: requiredText(milestone.title, `${field}.title`, { max: LIMITS.title }),
    value,
    ...(description !== undefined && { description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const milestones = requireList(value.milestones, "milestones", { ...LIMITS.milestones, noun: "milestones" }).map(validMilestone);
  requireDistinctText(milestones.map((milestone) => milestone.title), "milestones[].title");
  requireAllOrNone(milestones, "description", "milestones");
  const values = milestones.map((milestone) => milestone.value);
  if (Math.min(...values) * LIMITS.minShareDivisor < Math.max(...values)) {
    throw new TypeError(`The smallest milestone value must be at least 1/${LIMITS.minShareDivisor} of the largest`);
  }
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return { ...presentationText(value), ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), milestones };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutWrappedArrow(chart, measureText, options, localize);
  return {
    body: React.createElement(WrappedArrowBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
