import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredNumber,
  requiredText,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { VelocityFunnelBody, layoutVelocityFunnel } from "./funnel-velocity-stepped-bands-count-heights-time-lengths.jsx";

export const id = "funnel-velocity-stepped-bands-count-heights-time-lengths";

// A stage shorter than 1 / minDurationDivisor of the whole elapsed time would draw thinner than its own band can show.
const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, title: 24, unit: 12, heading: 40, minDurationDivisor: 40 });

export const systemInstruction =
  "Show a velocity funnel: three to six ordered stages laid left to right as one stepped band, where each stage's height is exactly how many entered it and its length is exactly how long they spent in it, so the reader sees where people drop out and where time is lost at once. " +
  "It suits sales pipeline velocity, hiring pipelines, customer onboarding, support escalations and approval processes. " +
  `Give each stage a title of 1–${LIMITS.title} characters, its supplied count as a whole number of zero or more (the first stage at least one) that never increases from one stage to the next, and its supplied duration in the stage as a positive number, all durations in one unit. ` +
  `No stage's duration may be shorter than 1/${LIMITS.minDurationDivisor} of all durations added together. ` +
  `unit (1–${LIMITS.unit} characters) names the duration unit, such as days or weeks. ` +
  `countLabel names what the heights count, such as Deals entering each stage; durationLabel names what the lengths show, such as Average days in stage; rateLabel names the derived share each stage keeps from the previous one, rounded, such as Kept from the previous stage, rounded; totalLabel names the derived total of all durations, such as Lead to close. Each is 1–${LIMITS.heading} characters, distinct, in the request's language. ` +
  "Shares and the total are calculated by the drawing. Use only counts and durations the request supplies; never invent, estimate or round them. " +
  presentationInstruction("that names the process being measured");

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const stageProperties = {
  title: text(LIMITS.title),
  count: { type: "integer", minimum: 0 },
  duration: { type: "number", exclusiveMinimum: 0 },
};
const HEADINGS = ["countLabel", "durationLabel", "rateLabel", "totalLabel"];

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: LIMITS.stages.min,
      maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "count", "duration"] },
    },
    unit: text(LIMITS.unit),
    ...Object.fromEntries(HEADINGS.map((field) => [field, text(LIMITS.heading)])),
  },
  required: ["stages", "unit", ...HEADINGS],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validStage(stage, index) {
  const field = `stages[${index}]`;
  requireObject(stage, field);
  requireKnownFields(stage, field, stageProperties);
  return {
    title: requiredText(stage.title, `${field}.title`, { max: LIMITS.title }),
    count: requiredNumber(stage.count, `${field}.count`, { min: index ? 0 : 1, integer: true }),
    duration: requiredNumber(stage.duration, `${field}.duration`, { min: Number.MIN_VALUE }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  stages.slice(1).forEach((stage, index) => {
    if (stage.count > stages[index].count) throw new TypeError(`stages[${index + 1}].count must not exceed the previous stage's count`);
  });
  const total = sumAmounts(stages.map((stage) => stage.duration));
  if (!Number.isFinite(total)) throw new TypeError("Stage durations must sum to a finite total");
  stages.forEach((stage, index) => {
    if (stage.duration * LIMITS.minDurationDivisor < total) throw new TypeError(`stages[${index}].duration must be at least 1/${LIMITS.minDurationDivisor} of all durations added together`);
  });
  const headings = HEADINGS.map((field) => requiredText(value[field], field, { max: LIMITS.heading }));
  requireDistinctText(headings, HEADINGS.join(", "));
  return {
    ...presentationText(value),
    stages,
    unit: requiredText(value.unit, "unit", { max: LIMITS.unit }),
    ...Object.fromEntries(HEADINGS.map((field, index) => [field, headings[index]])),
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutVelocityFunnel(parameters, measureText, options, localize);
  return {
    body: React.createElement(VelocityFunnelBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
