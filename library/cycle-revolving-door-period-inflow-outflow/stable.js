import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { RevolvingDoorBody, layoutRevolvingDoor } from "./cycle-revolving-door-period-inflow-outflow.jsx";

export const id = "cycle-revolving-door-period-inflow-outflow";

// A door has four compartments, one per period; each compartment holds at most groupTokens tokens per group.
const LIMITS = Object.freeze({ periods: 4, label: 12, groupLabel: 16, totalLabel: 28, unit: 20, markValue: 1e9, groupTokens: 12 });

export const systemInstruction = `Show a year of inflow and outflow as a revolving door seen from above at three quarters: four compartments turning in order, one per period, each holding unit tokens for what came in and what went out, with the derived net change per period beside it and for the whole cycle on the door's canopy. Use for employee hires and leavers by quarter, customers won and churned by quarter, suppliers added and dropped by season, members joining and leaving by term.
Give unit, the plural noun for what is counted (1 to ${LIMITS.unit} characters, such as people or customers); markValue, the whole number one token stands for, chosen so every count divides by it exactly and no group needs more than ${LIMITS.groupTokens} tokens; inLabel, the name of what came in (1 to ${LIMITS.groupLabel} characters, such as Hires); outLabel, the name of what went out (1 to ${LIMITS.groupLabel} characters, such as Leavers); totalLabel, the heading over the derived net change for all four periods (1 to ${LIMITS.totalLabel} characters, such as Net change in 2026); and exactly ${LIMITS.periods} periods in time order, each with a label (1 to ${LIMITS.label} characters, such as Q1), inCount and outCount, the supplied whole numbers that came in and went out in that period. Use only supplied counts; never invent, estimate or round them. Net changes are derived from the counts.
${presentationInstruction("that names the turnover")}`;

const periodProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  inCount: { type: "integer", minimum: 0, description: "Supplied whole number that came in during this period; a whole multiple of markValue." },
  outCount: { type: "integer", minimum: 0, description: "Supplied whole number that went out during this period; a whole multiple of markValue." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    markValue: { type: "integer", minimum: 1, maximum: LIMITS.markValue, description: `Members one token stands for: every count divides by it, at most ${LIMITS.groupTokens} tokens per group.` },
    inLabel: { type: "string", minLength: 1, maxLength: LIMITS.groupLabel },
    outLabel: { type: "string", minLength: 1, maxLength: LIMITS.groupLabel },
    totalLabel: { type: "string", minLength: 1, maxLength: LIMITS.totalLabel },
    periods: {
      type: "array", minItems: LIMITS.periods, maxItems: LIMITS.periods,
      items: { type: "object", additionalProperties: false, properties: periodProperties, required: ["label", "inCount", "outCount"] },
    },
  },
  required: ["unit", "markValue", "inLabel", "outLabel", "totalLabel", "periods"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validCount(value, field, markValue) {
  const count = requiredNumber(value, field, { min: 0, max: markValue * LIMITS.groupTokens, integer: true });
  if (count % markValue !== 0) throw new TypeError(`${field} ${count} is not a whole number of tokens at ${markValue} per token; choose a markValue that divides every count`);
  return count;
}

function validPeriod(period, index, markValue) {
  const path = `periods[${index}]`;
  requireObject(period, path);
  requireKnownFields(period, path, periodProperties);
  return {
    label: requiredText(period.label, `${path}.label`, { max: LIMITS.label }),
    inCount: validCount(period.inCount, `${path}.inCount`, markValue), outCount: validCount(period.outCount, `${path}.outCount`, markValue),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const markValue = requiredNumber(value.markValue, "markValue", { min: 1, max: LIMITS.markValue, integer: true });
  const periods = requireList(value.periods, "periods", { min: LIMITS.periods, max: LIMITS.periods, noun: "periods" }).map((period, index) => validPeriod(period, index, markValue));
  requireDistinctText(periods.map((period) => period.label), "period labels");
  const inLabel = requiredText(value.inLabel, "inLabel", { max: LIMITS.groupLabel }), outLabel = requiredText(value.outLabel, "outLabel", { max: LIMITS.groupLabel });
  requireDistinctText([inLabel, outLabel], "inLabel and outLabel");
  return {
    ...presentationText(value), unit: requiredText(value.unit, "unit", { max: LIMITS.unit }), markValue, inLabel, outLabel,
    totalLabel: requiredText(value.totalLabel, "totalLabel", { max: LIMITS.totalLabel }), periods,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRevolvingDoor(parameters, measureText, options, localize);
  return { body: React.createElement(RevolvingDoorBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
