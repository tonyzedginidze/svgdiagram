import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requireObject,
  requirePeriodSpan,
  requiredExactText,
  requiredText,
  validPeriods,
} from "svgdiagram-ai/kit";
import {
  IsometricScheduleBody,
  layoutIsometricSchedule,
} from "./roadmap-isometric-period-grid-raised-duration-bars.jsx";

export const id = "roadmap-isometric-period-grid-raised-duration-bars";

const LIMITS = Object.freeze({
  periods: { min: 3, max: 7 },
  period: 12,
  initiatives: { min: 2, max: 5 },
  title: 32,
});

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const initiativeProperties = {
  title: text(LIMITS.title),
  start: text(LIMITS.period),
  end: text(LIMITS.period),
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    periods: {
      type: "array",
      minItems: LIMITS.periods.min,
      maxItems: LIMITS.periods.max,
      items: text(LIMITS.period),
    },
    initiatives: {
      type: "array",
      minItems: LIMITS.initiatives.min,
      maxItems: LIMITS.initiatives.max,
      items: {
        type: "object",
        additionalProperties: false,
        properties: initiativeProperties,
        required: ["title", "start", "end"],
      },
    },
  },
  required: ["periods", "initiatives"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish,
  accent: { type: "color", label: "Duration bars", optional: true },
};

export const systemInstruction = `Show a compact isometric Gantt schedule with two to five supplied tasks across three to seven named periods. Suitable for product releases, event preparation and office moves. periods lists distinct exact labels up to 12 characters in their supplied chronological order. Columns have equal width and retain every supplied period, including empty periods. initiatives lists two to five records in supplied row order: title up to 32 characters names the task, while start and end exactly match supplied period labels. Both endpoints are inclusive; a one-period task uses the same label for start and end. Preserve overlaps between tasks and repeated task titles as separate rows. Take every period and assignment from the request; never invent or stretch dates, numeric durations, dependencies, owners, completion or capacity. The drawing shows period membership rather than precise elapsed-day duration; all bars have the same height, which carries no data. ${presentationInstruction("that names the schedule")}`;

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const periods = validPeriods(value.periods, {
    ...LIMITS.periods,
    maxLength: LIMITS.period,
  });
  const initiatives = requireList(value.initiatives, "initiatives", {
    ...LIMITS.initiatives,
    noun: "tasks",
  }).map((initiative, index) => {
    const field = `initiatives[${index}]`;
    requireKnownFields(initiative, field, initiativeProperties);
    const valid = {
      title: requiredText(initiative.title, `${field}.title`, { max: LIMITS.title }),
      start: requiredExactText(initiative.start, `${field}.start`, { max: LIMITS.period }),
      end: requiredExactText(initiative.end, `${field}.end`, { max: LIMITS.period }),
    };
    requirePeriodSpan(periods, valid, field);
    return valid;
  });
  return { ...presentationText(value), periods, initiatives };
}

export function render(parameters, { measureText, options, theme, label: localize = englishLabels }) {
  const layout = layoutIsometricSchedule(parameters, measureText, options, localize);
  return {
    body: React.createElement(IsometricScheduleBody, {
      layout,
      accent: options.accent ?? theme.colors.accent,
    }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
