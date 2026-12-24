import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireList, requireObject, requirePeriodSpan,
  requiredText, validPeriods,
} from "svgdiagram-ai/kit";
import { PhaseBarsBody, layoutPhaseBars } from "./timeline-phase-bars-period-axis.jsx";

export const id = "timeline-phase-bars-period-axis";

export const systemInstruction = `Show two to eight phases on a shared period axis, such as a project, construction schedule or hiring plan. Each phase has a supplied start and end period; overlapping phases keep separate rows. Do not invent times for undated process steps.
List two to twelve consecutive periods in chronological order, using labels of one kind such as months, quarters, weeks or years. Labels are unique, at most 12 characters, and must distinguish different years when needed. Columns have equal widths and represent periods, not precise elapsed-day durations. Preserve the supplied period granularity without inventing partial-period dates.
Each phase has title up to 32 characters, optional description up to 60 characters, and start and end matching period labels exactly. Both endpoints are inclusive: a phase beginning and ending in one period spans that entire column. End cannot precede start. Use only times supplied in the request. ${presentationInstruction("that names the plan")}`;

const LIMITS = Object.freeze({ periods: { min: 2, max: 12 }, period: 12, phases: { min: 2, max: 8 }, title: 32, description: 60 });

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    periods: {
      type: "array",
      minItems: LIMITS.periods.min,
      maxItems: LIMITS.periods.max,
      items: { type: "string", maxLength: LIMITS.period },
    },
    phases: {
      type: "array",
      minItems: LIMITS.phases.min,
      maxItems: LIMITS.phases.max,
      items: {
        type: "object",
        properties: {
          title: { type: "string", maxLength: LIMITS.title },
          description: { type: "string", maxLength: LIMITS.description },
          start: { type: "string", maxLength: LIMITS.period },
          end: { type: "string", maxLength: LIMITS.period },
        },
        required: ["title", "start", "end"],
      },
    },
  },
  required: ["periods", "phases"],
};

export const options = {
  ...Object.fromEntries(["cardShape", "colors", "palette", "borderWeight", "shadow", "typography", "spacing", "alignment", "finish"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validPhase(phase, index, periods) {
  const field = `phases[${index}]`;
  requireObject(phase, field);
  const description = optionalText(phase.description, `${field}.description`, { max: LIMITS.description });
  const valid = {
    title: requiredText(phase.title, `${field}.title`, { max: LIMITS.title }),
    ...(description !== undefined && { description }),
    start: requiredText(phase.start, `${field}.start`, { max: LIMITS.period }),
    end: requiredText(phase.end, `${field}.end`, { max: LIMITS.period }),
  };
  requirePeriodSpan(periods, valid, field);
  return valid;
}

export function validate(value) {
  requireObject(value, "parameters");
  const periods = validPeriods(value.periods, { ...LIMITS.periods, maxLength: LIMITS.period });
  requireList(value.phases, "phases", { ...LIMITS.phases, noun: "phases" });
  const phases = value.phases.map((phase, index) => validPhase(phase, index, periods));
  return { ...presentationText(value), periods, phases };
}

export function render({ title, subtext, periods, phases }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPhaseBars({ periods, phases }, measureText, options, localize);
  return {
    body: React.createElement(PhaseBarsBody, { phases, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
