import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { SafetyNetBody, layoutSafetyNet } from "./framework-safety-net-holes-caught-missed.jsx";

export const id = "framework-safety-net-holes-caught-missed";

const LIMITS = Object.freeze({
  gaps: { min: 4, max: 8 }, label: 22, valueLabel: 32, countLabel: 20, prefix: 3, suffix: 12, markValue: 1e9, caughtBalls: 60, gapBalls: 20,
});

export const systemInstruction = `Show one safety net, control or policy and the known gaps in its coverage as a net stretched between four posts, seen from above: ${LIMITS.gaps.min} to ${LIMITS.gaps.max} named holes torn in it, each hole's area to scale of its exposure; the units the net caught rest in it as balls, and the units that got through each gap lie as balls on the floor beneath that hole. Use it for fraud rules and the fraud they missed, QA checks and escaped defects, security controls and incidents, insurance cover and uninsured claims, or onboarding checks and churned accounts.
Give valueLabel, 1 to ${LIMITS.valueLabel} characters naming what the exposures measure, such as Estimated annual exposure, with an optional prefix of up to ${LIMITS.prefix} characters and suffix of up to ${LIMITS.suffix} that preserve the supplied unit; omit unknown units. Give countLabel, 1 to ${LIMITS.countLabel} characters naming what is counted, such as Fraud cases. Give markValue, the supplied whole number of units one ball stands for (1 when each ball is one unit), and caught, the supplied whole number of units the net stopped, a multiple of markValue of at most ${LIMITS.caughtBalls} balls.
Give gaps, in the supplied order, each with a distinct label of 1 to ${LIMITS.label} characters naming the gap, value, its supplied exposure as a positive number in the valueLabel's unit, and count, the supplied whole number of units that got through that gap, a multiple of markValue of at most ${LIMITS.gapBalls} balls. The catch rate is derived from caught and the counts. Use only supplied numbers; never invent, estimate, round or rescale them.
${presentationInstruction("that names the safety net and what slips through it")}`;

const gapProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0, description: "Supplied exposure of the gap in the valueLabel's unit; the hole's area is to scale of it." },
  count: { type: "integer", minimum: 0, description: "Supplied whole number of units that got through the gap, a multiple of markValue." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel, description: "What the exposures measure, such as Estimated annual exposure." },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    countLabel: { type: "string", minLength: 1, maxLength: LIMITS.countLabel, description: "What is counted, such as Fraud cases." },
    markValue: { type: "integer", minimum: 1, maximum: LIMITS.markValue, description: "Units one ball stands for." },
    caught: { type: "integer", minimum: 0, description: `Supplied whole number of units the net stopped, a multiple of markValue, at most ${LIMITS.caughtBalls} balls.` },
    gaps: {
      type: "array", minItems: LIMITS.gaps.min, maxItems: LIMITS.gaps.max, description: "The gaps torn in the net, in the supplied order.",
      items: { type: "object", additionalProperties: false, properties: gapProperties, required: ["label", "value", "count"] },
    },
  },
  required: ["valueLabel", "countLabel", "markValue", "caught", "gaps"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function wholeBalls(count, path, markValue, most) {
  if (count % markValue) throw new TypeError(`${path} ${count} is not a whole number of balls at ${markValue} per ball`);
  if (count / markValue > most) throw new TypeError(`${path} gives ${count / markValue} balls; choose a markValue that gives at most ${most}`);
  return count;
}

function validGap(gap, index, markValue) {
  const path = `gaps[${index}]`;
  requireObject(gap, path);
  requireKnownFields(gap, path, gapProperties);
  const value = requiredNumber(gap.value, `${path}.value`);
  if (!(value > 0)) throw new TypeError(`${path}.value must be a positive exposure`);
  const count = wholeBalls(requiredNumber(gap.count, `${path}.count`, { min: 0, integer: true }), `${path}.count`, markValue, LIMITS.gapBalls);
  return { label: requiredText(gap.label, `${path}.label`, { max: LIMITS.label }), value, count };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel });
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const countLabel = requiredText(value.countLabel, "countLabel", { max: LIMITS.countLabel });
  const markValue = requiredNumber(value.markValue, "markValue", { min: 1, max: LIMITS.markValue, integer: true });
  const caught = wholeBalls(requiredNumber(value.caught, "caught", { min: 0, integer: true }), "caught", markValue, LIMITS.caughtBalls);
  const gaps = requireList(value.gaps, "gaps", { ...LIMITS.gaps, noun: "gaps" }).map((gap, index) => validGap(gap, index, markValue));
  requireDistinctText(gaps.map((gap) => gap.label), "gap labels");
  if (!(sumAmounts([caught, ...gaps.map((gap) => gap.count)]) > 0)) throw new TypeError("caught and the gap counts total zero, so there is no catch rate to show");
  return {
    ...presentationText(value), valueLabel, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), countLabel, markValue, caught, gaps,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSafetyNet(parameters, measureText, options, localize);
  return { body: React.createElement(SafetyNetBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
