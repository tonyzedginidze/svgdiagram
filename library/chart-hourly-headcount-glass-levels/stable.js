import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { HeadcountGlassBody, layoutHeadcountGlass } from "./chart-hourly-headcount-glass-levels.jsx";

export const id = "chart-hourly-headcount-glass-levels";

const LIMITS = Object.freeze({ periods: { min: 6, max: 18 }, count: { min: 0, max: 12 }, required: { min: 1, max: 12 }, label: 5, unit: 28 });

const periodFields = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Start time of the one-hour slot, such as 06:00." },
  count: { type: "integer", minimum: LIMITS.count.min, maximum: LIMITS.count.max, description: "People on duty during the hour; one figure is drawn per person." },
  required: { type: "integer", minimum: LIMITS.required.min, maximum: LIMITS.required.max, description: "People the hour needs on duty; the glass box rises to this level." },
};

export const systemInstruction = `Compare the people on duty in each hour of one day against the people each hour needs, as a row of hour columns on a shared plinth: one person figure stacked per person on duty inside a glass box as tall as the requirement, empty glass where the hour is short and figures above the lid where it has more than required, with derived person-hours short and above. Use it for contact-center agents by hour, nurses on a ward per hour, store staff across opening hours, or warehouse pickers through a shift.
Give the unit, up to ${LIMITS.unit} characters, saying what one figure stands for, such as 1 agent on duty. Give ${LIMITS.periods.min} to ${LIMITS.periods.max} consecutive one-hour periods in time order, each with a label of 1 to ${LIMITS.label} characters giving the hour's start time (06:00), the whole number of people on duty from ${LIMITS.count.min} to ${LIMITS.count.max} as count, and the whole number of people the hour requires from ${LIMITS.required.min} to ${LIMITS.required.max} as required. Counts and requirements come only from the request: never invent, rescale or round them. Period labels differ from each other.
${presentationInstruction("that names the staffing being compared")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "What one figure stands for, such as 1 agent on duty." },
    periods: { type: "array", minItems: LIMITS.periods.min, maxItems: LIMITS.periods.max, items: { type: "object", additionalProperties: false, properties: periodFields, required: Object.keys(periodFields) } },
  },
  required: ["unit", "periods"],
};

export const options = {
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Accent", optional: true },
};

function validPeriod(period, index) {
  const path = `periods[${index}]`;
  requireKnownFields(period, path, periodFields);
  return {
    label: requiredText(period.label, `${path}.label`, { max: LIMITS.label }),
    count: requiredNumber(period.count, `${path}.count`, { ...LIMITS.count, integer: true }),
    required: requiredNumber(period.required, `${path}.required`, { ...LIMITS.required, integer: true }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const unit = requiredText(value.unit, "unit", { max: LIMITS.unit });
  const periods = requireList(value.periods, "periods", { ...LIMITS.periods, noun: "periods" }).map(validPeriod);
  requireDistinctText(periods.map((period) => period.label), "period labels");
  return { ...presentationText(value), unit, periods };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutHeadcountGlass(parameters, measureText, options, localize);
  return { body: React.createElement(HeadcountGlassBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
