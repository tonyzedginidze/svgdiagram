import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { RunwayBody, layoutRunway } from "./gauge-isometric-runway-months-remaining.jsx";

export const id = "gauge-isometric-runway-months-remaining";

const LIMITS = Object.freeze({ months: [3, 18], month: 7, milestones: 4, label: 22, remainingLabel: 28 });

const milestoneProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  date: { type: "string", minLength: 1, maxLength: LIMITS.month },
};

export const systemInstruction = `Show how long something lasts at the current rate as a runway: the strip is exactly one segment long for every period that remains, with the first period at the near end where a plane takes off and the last at the far end where the runway stops. Suits a startup's cash runway, months of budget left on a project, weeks of stock on hand or a notice period.
Give months, the ${LIMITS.months[0]} to ${LIMITS.months[1]} remaining periods in order from the current one to the last one covered, each a distinct label of 1–${LIMITS.month} characters as written (such as Nov 26 or W14); the number of periods comes only from the request and is never rounded, padded or estimated. Give remainingLabel of 1–${LIMITS.remainingLabel} characters that completes the count on the far-end board in the request's terms (such as months of cash left or weeks of stock left); the diagram derives the count itself. Optionally give up to ${LIMITS.milestones} milestones the request names, each with a label of 1–${LIMITS.label} characters and date, the exact label of the period it falls in; at most one milestone per period, and never invent a milestone or its timing. ${presentationInstruction("that names what is running out")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    months: { type: "array", minItems: LIMITS.months[0], maxItems: LIMITS.months[1], items: { type: "string", minLength: 1, maxLength: LIMITS.month } },
    remainingLabel: { type: "string", minLength: 1, maxLength: LIMITS.remainingLabel },
    milestones: { type: "array", maxItems: LIMITS.milestones, items: { type: "object", additionalProperties: false, properties: milestoneProperties, required: ["label", "date"] } },
  },
  required: ["months", "remainingLabel"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const months = requireList(value.months, "months", { min: LIMITS.months[0], max: LIMITS.months[1], noun: "periods" }).map((month, index) => requiredExactText(month, `months[${index}]`, { max: LIMITS.month }));
  requireDistinctText(months, "period labels");
  const supplied = value.milestones === undefined ? [] : requireList(value.milestones, "milestones", { max: LIMITS.milestones, noun: "milestones" });
  const milestones = supplied.map((milestone, index) => {
    const field = `milestones[${index}]`;
    requireKnownFields(milestone, field, milestoneProperties);
    const date = requiredExactText(milestone.date, `${field}.date`, { max: LIMITS.month });
    if (!months.includes(date)) throw new TypeError(`${field}.date must be the exact label of one of the supplied periods`);
    return { label: requiredText(milestone.label, `${field}.label`, { max: LIMITS.label }), date };
  });
  if (new Set(milestones.map((milestone) => milestone.date)).size !== milestones.length) throw new TypeError("Each period holds at most one milestone on this runway");
  return { ...presentationText(value), months, remainingLabel: requiredText(value.remainingLabel, "remainingLabel", { max: LIMITS.remainingLabel }), ...(value.milestones !== undefined && { milestones }) };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutRunway(parameters, measureText, options);
  return {
    body: React.createElement(RunwayBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
