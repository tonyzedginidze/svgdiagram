import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { MonteCarloCubeGatesBody, layoutMonteCarloCubeGates } from "./chart-monte-carlo-unit-cube-gates.jsx";

export const id = "chart-monte-carlo-unit-cube-gates";

const LIMITS = Object.freeze({
  periods: { min: 5, max: 12 }, date: 8, label: 32, unit: 20, targetLabel: 16, markValue: 1e9, columnCubes: 12, totalCubes: 120,
});

export const systemInstruction = `Show a Monte Carlo completion forecast as a histogram of unit cubes on one date axis: each period is a consecutive finish window, its column holds exactly as many cubes as the simulation runs that finished in it divided by markValue, and the 50%, 85% and 95% confidence dates stand as gates across the axis, derived from the cumulative share of runs. Use for any simulated or sampled finish date: a software backlog's delivery forecast, a construction phase's completion, a hiring plan's fill date, a migration cutover or a product launch readiness.
Give unit, the plural noun for what is counted (1 to ${LIMITS.unit} characters, such as runs or trials); markValue, the whole number of runs one cube stands for, chosen so every count divides by it exactly, no period needs more than ${LIMITS.columnCubes} cubes and all periods together at most ${LIMITS.totalCubes}; label, what the dates mark (1 to ${LIMITS.label} characters, such as Week the backlog finishes); periods, ${LIMITS.periods.min} to ${LIMITS.periods.max} consecutive equal finish windows in chronological order, each with date, the last day of the window as written (1 to ${LIMITS.date} characters, such as 13 Mar or W14, all distinct), and count, the supplied whole number of runs that finished after the previous date and on or before this one, zero allowed. Optional targetDate, exactly one of the period dates, and targetLabel naming it (1 to ${LIMITS.targetLabel} characters, such as Committed or Launch), are given together only when the request names a committed or promised date. Use only supplied counts and dates; never invent, estimate, smooth or rebin them. Confidence dates and cumulative shares are derived from the counts.
${presentationInstruction("that names the forecast and its most useful confidence date")}`;

const periodProperties = {
  date: { type: "string", minLength: 1, maxLength: LIMITS.date, description: "Last day of the finish window, as written." },
  count: { type: "integer", minimum: 0, description: "Supplied whole number of runs finishing in this window; a whole multiple of markValue." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun for what is counted, such as runs." },
    markValue: { type: "integer", minimum: 1, maximum: LIMITS.markValue, description: `Runs one cube stands for: every count divides by it, at most ${LIMITS.columnCubes} cubes per period and ${LIMITS.totalCubes} in all.` },
    label: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "What the period dates mark." },
    periods: {
      type: "array", minItems: LIMITS.periods.min, maxItems: LIMITS.periods.max, description: "Consecutive equal finish windows, earliest first.",
      items: { type: "object", additionalProperties: false, properties: periodProperties, required: ["date", "count"] },
    },
    targetDate: { type: "string", minLength: 1, maxLength: LIMITS.date, description: "Exactly one of the period dates: the committed or promised finish." },
    targetLabel: { type: "string", minLength: 1, maxLength: LIMITS.targetLabel, description: "Name of the committed date, given with targetDate." },
  },
  required: ["unit", "markValue", "label", "periods"],
};

export const options = {
  accent: { type: "color", label: "On-time cubes and gates", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validPeriod(period, index, markValue) {
  const path = `periods[${index}]`;
  requireKnownFields(period, path, periodProperties);
  const count = requiredNumber(period.count, `${path}.count`, { min: 0, integer: true });
  if (count % markValue !== 0) throw new TypeError(`${path}.count ${count} is not a whole number of cubes at ${markValue} per cube; choose a markValue that divides every count`);
  if (count / markValue > LIMITS.columnCubes) throw new TypeError(`${path}.count ${count} needs ${count / markValue} cubes at ${markValue} per cube; choose a markValue that gives at most ${LIMITS.columnCubes}`);
  return { date: requiredText(period.date, `${path}.date`, { max: LIMITS.date }), count };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const markValue = requiredNumber(value.markValue, "markValue", { min: 1, max: LIMITS.markValue, integer: true });
  const periods = requireList(value.periods, "periods", { min: LIMITS.periods.min, max: LIMITS.periods.max, noun: "periods" }).map((period, index) => validPeriod(period, index, markValue));
  requireDistinctText(periods.map((period) => period.date), "period dates");
  const cubes = periods.reduce((sum, period) => sum + period.count / markValue, 0);
  if (!cubes) throw new TypeError("periods need at least one run; every count is zero");
  if (cubes > LIMITS.totalCubes) throw new TypeError(`periods need ${cubes} cubes at ${markValue} per cube; choose a markValue that gives at most ${LIMITS.totalCubes} in all`);
  const targetLabel = optionalText(value.targetLabel, "targetLabel", { max: LIMITS.targetLabel });
  if ((value.targetDate === undefined) !== (targetLabel === undefined)) throw new TypeError("targetDate and targetLabel are given together or not at all");
  const target = value.targetDate === undefined ? {} : { targetDate: requiredExactText(value.targetDate, "targetDate", { max: LIMITS.date }), targetLabel };
  if (target.targetDate !== undefined && !periods.some((period) => period.date === target.targetDate)) {
    throw new TypeError(`targetDate "${target.targetDate}" must exactly equal one of the period dates: ${periods.map((period) => period.date).join(", ")}`);
  }
  return {
    ...presentationText(value), unit: requiredText(value.unit, "unit", { max: LIMITS.unit }), markValue, label: requiredText(value.label, "label", { max: LIMITS.label }), periods, ...target,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMonteCarloCubeGates(parameters, measureText, options, localize);
  return { body: React.createElement(MonteCarloCubeGatesBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
