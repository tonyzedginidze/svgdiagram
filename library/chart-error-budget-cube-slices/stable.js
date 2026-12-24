import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ErrorBudgetSlicesBody, budgetLedger, layoutErrorBudgetSlices } from "./chart-error-budget-cube-slices.jsx";

export const id = "chart-error-budget-cube-slices";

const LIMITS = Object.freeze({
  target: { min: 90, max: 99.9999 }, horizonLength: { min: 7, max: 31 }, markValue: 1e6, budgetCubes: { min: 3, max: 12 },
  events: { min: 1, max: 6 }, label: 16, chip: 32,
});

export const systemInstruction = `Show an error budget being spent over one service-level window, as a block of unit cubes cut into daily slices: the first slice stands at the full budget of allowed downtime minutes derived from the service-level objective, each later slice stands at what is left at the end of its day, and every incident takes its own minutes out as hollow cubes on the day it happened, so the block steps down. A dashed line falls evenly from the full budget to zero on the last day, so slices above it are spending slower than an even pace and slices below it faster. Use for any time-based objective tracked as an error budget: API availability, checkout success, data-freshness or latency objectives, managed-service uptime.
Give target, the objective as a percentage below 100 (${LIMITS.target.min} to ${LIMITS.target.max}, such as 99.9 for 99.9%); horizonLength, the window in whole days (${LIMITS.horizonLength.min} to ${LIMITS.horizonLength.max}, such as 30 or 28); elapsed, how many whole days of the window have passed (1 to horizonLength); markValue, the whole number of budget minutes one cube stands for, chosen so the budget, (100 - target)% of horizonLength x 1440 minutes, is ${LIMITS.budgetCubes.min} to ${LIMITS.budgetCubes.max} cubes; events, ${LIMITS.events.min} to ${LIMITS.events.max} incidents in the order they happened, each with label naming it (1 to ${LIMITS.label} characters), start, the window day it happened on (1 to elapsed, never earlier than the previous incident's day), and value, the downtime minutes it spent from the budget. Incidents together never spend more than the budget. Use only supplied numbers; never invent, estimate or round them.
${presentationInstruction("that names the service and its objective")}`;

const eventProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  start: { type: "integer", minimum: 1, maximum: LIMITS.horizonLength.max, description: "Window day the incident happened on, 1 to elapsed." },
  value: { type: "number", exclusiveMinimum: 0, description: "Downtime minutes the incident spent from the budget." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    target: { type: "number", minimum: LIMITS.target.min, maximum: LIMITS.target.max, description: "Service-level objective as a percentage, where 99.9 means 99.9%." },
    horizonLength: { type: "integer", minimum: LIMITS.horizonLength.min, maximum: LIMITS.horizonLength.max, description: "Window length in whole days." },
    elapsed: { type: "integer", minimum: 1, maximum: LIMITS.horizonLength.max, description: "Whole days of the window already passed, at most horizonLength." },
    markValue: { type: "integer", minimum: 1, maximum: LIMITS.markValue, description: `Budget minutes one cube stands for, so the budget is ${LIMITS.budgetCubes.min} to ${LIMITS.budgetCubes.max} cubes.` },
    events: {
      type: "array", minItems: LIMITS.events.min, maxItems: LIMITS.events.max,
      items: { type: "object", additionalProperties: false, properties: eventProperties, required: ["label", "start", "value"] },
    },
  },
  required: ["target", "horizonLength", "elapsed", "markValue", "events"],
};

export const options = {
  accent: { type: "color", label: "Budget cube accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validEvent(event, index, elapsed, previousStart) {
  const path = `events[${index}]`;
  requireObject(event, path);
  requireKnownFields(event, path, eventProperties);
  const start = requiredNumber(event.start, `${path}.start`, { min: Math.max(1, previousStart), max: elapsed, integer: true });
  return { label: requiredText(event.label, `${path}.label`, { max: LIMITS.label }), start, value: requiredNumber(event.value, `${path}.value`, { min: Number.MIN_VALUE }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const target = requiredNumber(value.target, "target", LIMITS.target);
  const horizonLength = requiredNumber(value.horizonLength, "horizonLength", { ...LIMITS.horizonLength, integer: true });
  const elapsed = requiredNumber(value.elapsed, "elapsed", { min: 1, max: horizonLength, integer: true });
  const markValue = requiredNumber(value.markValue, "markValue", { min: 1, max: LIMITS.markValue, integer: true });
  const events = [];
  requireList(value.events, "events", { ...LIMITS.events, noun: "incidents" }).forEach((event, index) => {
    events.push(validEvent(event, index, elapsed, events.at(-1)?.start ?? 1));
  });
  const validated = { ...presentationText(value), target, horizonLength, elapsed, markValue, events };
  const ledger = budgetLedger(validated);
  const cubes = ledger.budget / markValue;
  if (cubes < LIMITS.budgetCubes.min || cubes > LIMITS.budgetCubes.max) {
    throw new TypeError(`The budget of ${ledger.budget} minutes is ${cubes} cubes at markValue ${markValue}; choose a markValue that makes it ${LIMITS.budgetCubes.min} to ${LIMITS.budgetCubes.max} cubes`);
  }
  if (ledger.remaining < 0) throw new TypeError(`events spend ${ledger.consumed} minutes, more than the ${ledger.budget}-minute budget; this design draws a budget that is not overspent`);
  ledger.chips.forEach((chip, index) => {
    if (chip.length > LIMITS.chip) throw new TypeError(`events[${index}] reads "${chip}", ${chip.length} characters; shorten its label so label and minutes fit ${LIMITS.chip}`);
  });
  return validated;
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutErrorBudgetSlices(parameters, measureText, options, localize);
  return { body: React.createElement(ErrorBudgetSlicesBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
