import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  DESIGN_STYLE_OPTIONS,
  presentationText,
  presentationInstruction,
  requireObject,
  requireList,
  requiredText,
  requiredExactText,
  optionalUnit,
  requiredNumber,
  requireDistinctText,
  requireKnownFields,
} from "svgdiagram-ai/kit";
import { layoutTrailProfile, TrailProfileBody } from "./journey-trail-elevation-profile-flagged-camps.jsx";

export const id = "journey-trail-elevation-profile-flagged-camps";

const LIMITS = Object.freeze({ stages: [4, 7], name: 18, label: 24, heading: 28, unit: 8, durationRatio: 8 });

export const systemInstruction = `Show a journey as a trail elevation profile: ordered stages laid left to right, each as wide as its duration, under a terrain whose height at every stage boundary is an exact value of one measure. It suits effort across a product launch, difficulty along a learning curve, friction along a customer journey, risk across project phases and cumulative cost across a build. valueLabel (up to ${LIMITS.heading} characters) names the measure, such as People on the launch. start is the measure's value where the journey begins. stages are ${LIMITS.stages[0]}–${LIMITS.stages[1]} stages in order: name (up to ${LIMITS.name} characters, distinct) names the stretch, duration is its positive length in the one unit given by unit (up to ${LIMITS.unit} characters, such as wk or km), label (up to ${LIMITS.label} characters) names the camp or milestone that ends the stage, and value is the measure there. Every value and start is a non-negative number in one unit and magnitude from the request; never invent, average or interpolate a value or a duration, and keep the longest stage within ${LIMITS.durationRatio} times the shortest. The highest value is marked as the summit automatically. Optional position is the exact name of the stage in progress; omit it when the request does not say where the journey stands. Optional prefix up to 3 characters and suffix up to 12 preserve the measure's supplied units; omit unknown units. ${presentationInstruction("that names the journey and its measure")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const stageSchema = {
  type: "object",
  properties: {
    name: textSchema(LIMITS.name),
    duration: { type: "number", exclusiveMinimum: 0 },
    label: textSchema(LIMITS.label),
    value: { type: "number", minimum: 0 },
  },
  required: ["name", "duration", "label", "value"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: textSchema(LIMITS.heading),
    start: { type: "number", minimum: 0 },
    unit: textSchema(LIMITS.unit),
    stages: { type: "array", items: stageSchema, minItems: LIMITS.stages[0], maxItems: LIMITS.stages[1] },
    position: textSchema(LIMITS.name),
    prefix: textSchema(3),
    suffix: textSchema(12),
  },
  required: ["valueLabel", "start", "unit", "stages"],
  additionalProperties: false,
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validStages(stages) {
  requireList(stages, "stages", { min: LIMITS.stages[0], max: LIMITS.stages[1], noun: "stages" });
  const valid = stages.map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageSchema.properties);
    const duration = requiredNumber(stage.duration, `${field}.duration`, { min: 0 });
    if (duration === 0) throw new TypeError(`${field}.duration must be greater than 0`);
    return {
      name: requiredExactText(stage.name, `${field}.name`, { max: LIMITS.name }),
      duration,
      label: requiredText(stage.label, `${field}.label`, { max: LIMITS.label }),
      value: requiredNumber(stage.value, `${field}.value`, { min: 0 }),
    };
  });
  requireDistinctText(valid.map((stage) => stage.name), "stages names");
  const durations = valid.map((stage) => stage.duration);
  if (Math.max(...durations) > Math.min(...durations) * LIMITS.durationRatio) {
    throw new TypeError(`stages durations must keep the longest within ${LIMITS.durationRatio} times the shortest so every stage stays readable at one scale`);
  }
  return valid;
}

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);
  const stages = validStages(v.stages);
  const start = requiredNumber(v.start, "start", { min: 0 });
  if (Math.max(start, ...stages.map((stage) => stage.value)) === 0) throw new TypeError("start and stages values must include at least one value above 0");
  const prefix = optionalUnit(v.prefix, "prefix", { max: 3 }),
    suffix = optionalUnit(v.suffix, "suffix", { max: 12 });
  let position;
  if (v.position !== undefined) {
    position = requiredExactText(v.position, "position", { max: LIMITS.name });
    if (!stages.some((stage) => stage.name === position)) {
      throw new TypeError(`position must be one stage name exactly (${stages.map((stage) => stage.name).join(", ")}); got ${JSON.stringify(position)}`);
    }
  }
  return {
    ...presentationText(v),
    valueLabel: requiredText(v.valueLabel, "valueLabel", { max: LIMITS.heading }),
    start,
    unit: requiredText(v.unit, "unit", { max: LIMITS.unit }),
    stages,
    ...(position !== undefined && { position }),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTrailProfile(parameters, measureText, options, localize);
  return {
    body: React.createElement(TrailProfileBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
