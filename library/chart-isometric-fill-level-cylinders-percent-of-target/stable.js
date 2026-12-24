import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber, requiredText } from "svgdiagram-ai/kit";
import { FillCylindersBody, MAX_ATTAINMENT, layoutFillCylinders } from "./chart-isometric-fill-level-cylinders-percent-of-target.jsx";

export const id = "chart-isometric-fill-level-cylinders-percent-of-target";
const LIMITS = Object.freeze({ metrics: { min: 3, max: 6 }, label: 24, targetLabel: 16, prefix: 3, suffix: 12 });

export const systemInstruction = `Show three to six supplied measures, each against its own target, as projected cylinders of equal size standing in one row on a shared plinth: every full cylinder stands for its target, and its accent fill rises exactly to the share of the target reached, with the unfilled rest above it. Suits sales quota attainment by region, fundraising toward campaign goals, OKR key results, migration or rollout completion and hiring plans. Give targetLabel of 1–${LIMITS.targetLabel} characters naming the targets in the request's own terms and language, such as Target, Quota, Goal or Plan. Give metrics in the supplied order, each with a distinct label of 1–${LIMITS.label} characters naming what is measured, value (the current actual, zero or more) and target (more than zero) in the same unit. A value may exceed its target up to ${MAX_ATTAINMENT} times it; the excess then rises above the full cylinder. Optional prefix of 1–${LIMITS.prefix} characters is that metric's currency symbol or code; optional suffix of 1–${LIMITS.suffix} characters is its unit or magnitude, such as M, % or customers. The diagram derives each percentage from value and target. Never invent values, targets, percentages or units. ${presentationInstruction("that names the measures and period")}`;

const metricProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", minimum: 0 },
  target: { type: "number", exclusiveMinimum: 0 },
  prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
  suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    targetLabel: { type: "string", minLength: 1, maxLength: LIMITS.targetLabel },
    metrics: {
      type: "array",
      minItems: LIMITS.metrics.min,
      maxItems: LIMITS.metrics.max,
      items: { type: "object", additionalProperties: false, properties: metricProperties, required: ["label", "value", "target"] },
    },
  },
  required: ["targetLabel", "metrics"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validMetric(metric, index) {
  const field = `metrics[${index}]`;
  requireObject(metric, field);
  requireKnownFields(metric, field, metricProperties);
  const value = requiredNumber(metric.value, `${field}.value`, { min: 0 });
  const target = requiredNumber(metric.target, `${field}.target`, { min: 0 });
  if (target === 0) throw new TypeError(`${field}.target must be more than zero, or the share reached is undefined`);
  if (value > MAX_ATTAINMENT * target) throw new TypeError(`${field}.value may be at most ${MAX_ATTAINMENT} times its target`);
  const prefix = optionalUnit(metric.prefix, `${field}.prefix`, { max: LIMITS.prefix });
  const suffix = optionalUnit(metric.suffix, `${field}.suffix`, { max: LIMITS.suffix });
  return { label: requiredText(metric.label, `${field}.label`, { max: LIMITS.label }), value, target, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }) };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const targetLabel = requiredText(value.targetLabel, "targetLabel", { max: LIMITS.targetLabel });
  const metrics = requireList(value.metrics, "metrics", { ...LIMITS.metrics, noun: "metrics" }).map(validMetric);
  requireDistinctText(metrics.map((metric) => metric.label), "metric labels");
  return { ...presentationText(value), targetLabel, metrics };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFillCylinders(chart, measureText, options, localize);
  return { body: React.createElement(FillCylindersBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
