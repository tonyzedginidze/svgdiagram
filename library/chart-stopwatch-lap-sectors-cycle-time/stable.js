import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber,
  requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { StopwatchLapsBody, layoutStopwatchLaps } from "./chart-stopwatch-lap-sectors-cycle-time.jsx";

export const id = "chart-stopwatch-lap-sectors-cycle-time";

const LIMITS = Object.freeze({ stages: { min: 3, max: 8 }, label: 24, heading: 24, unit: 12 });

export const systemInstruction = `Show ${LIMITS.stages.min} to ${LIMITS.stages.max} consecutive laps as sectors on a stopwatch dial whose full turn is a supplied time budget: each sector's angle is to scale with its duration, the part of a lap beyond one supplied per-lap target is marked as overrun, and the hand stops at the total of all laps. Use for sprint lengths within a quarter, cycle time per stage of a release, monthly close days within a half-year, or race and shift lap times.
Give durationUnit, the common unit of every time (1 to ${LIMITS.unit} characters, such as days); maximum, the full-dial time budget, which must be at least the sum of all durations; target, the per-lap target time; targetLabel naming the target (1 to ${LIMITS.heading} characters, such as Target sprint); belowLabel naming laps within the target and aboveLabel naming time over it (1 to ${LIMITS.heading} characters each); and totalLabel naming the elapsed total (1 to ${LIMITS.heading} characters).
Give the stages in the order they ran, each with a label of 1 to ${LIMITS.label} characters and its duration, a positive number in durationUnit. Every time, target and maximum comes only from the request; never invent numbers.
${presentationInstruction("that names what was timed")}`;

const stageProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  duration: { type: "number", exclusiveMinimum: 0 },
};

const heading = { type: "string", minLength: 1, maxLength: LIMITS.heading };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    durationUnit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    maximum: { type: "number", exclusiveMinimum: 0, description: "Full-dial time budget in durationUnit; at least the sum of all durations." },
    target: { type: "number", exclusiveMinimum: 0, description: "Per-lap target time in durationUnit; no more than maximum." },
    targetLabel: heading,
    belowLabel: heading,
    aboveLabel: heading,
    totalLabel: heading,
    stages: {
      type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["label", "duration"] },
    },
  },
  required: ["durationUnit", "maximum", "target", "targetLabel", "belowLabel", "aboveLabel", "totalLabel", "stages"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireKnownFields(stage, path, stageProperties);
  const duration = requiredNumber(stage.duration, `${path}.duration`, { min: 0 });
  if (!(duration > 0)) throw new TypeError(`${path}.duration must be greater than 0`);
  return { label: requiredText(stage.label, `${path}.label`, { max: LIMITS.label }), duration };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.label), "stage labels");
  const maximum = requiredNumber(value.maximum, "maximum", { min: 0 });
  if (!(maximum > 0)) throw new TypeError("maximum must be greater than 0");
  const target = requiredNumber(value.target, "target", { min: 0, max: maximum });
  if (!(target > 0)) throw new TypeError("target must be greater than 0");
  const total = sumAmounts(stages.map((stage) => stage.duration));
  if (!Number.isFinite(total) || total > maximum) throw new TypeError(`The stage durations total ${total}, more than maximum ${maximum}; maximum must hold every lap`);
  return {
    ...presentationText(value),
    durationUnit: requiredText(value.durationUnit, "durationUnit", { max: LIMITS.unit }),
    maximum, target,
    targetLabel: requiredText(value.targetLabel, "targetLabel", { max: LIMITS.heading }),
    belowLabel: requiredText(value.belowLabel, "belowLabel", { max: LIMITS.heading }),
    aboveLabel: requiredText(value.aboveLabel, "aboveLabel", { max: LIMITS.heading }),
    totalLabel: requiredText(value.totalLabel, "totalLabel", { max: LIMITS.heading }),
    stages,
  };
}

export function render(parameters, { measureText, options, theme, label: localize = englishLabels }) {
  const layout = layoutStopwatchLaps(parameters, measureText, options, localize);
  const accent = options.accent ?? theme.colors.accent;
  return { body: React.createElement(StopwatchLapsBody, { layout, options, accent }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
