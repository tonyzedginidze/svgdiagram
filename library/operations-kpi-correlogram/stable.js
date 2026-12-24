import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList, requiredExactText, requiredNumber,
} from "svgdiagram-ai/kit";
import { KpiCorrelogramBody, layoutKpiCorrelogram } from "./operations-kpi-correlogram.jsx";

export const id = "operations-kpi-correlogram";
const metricsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 18},
};
const periodsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 15},
};
const observationsFields = {
  metric: {"type": "string", "minLength": 1, "maxLength": 18},
  period: {"type": "string", "minLength": 1, "maxLength": 15},
  value: {"type": "number", "minimum": -10000000000.0, "maximum": 10000000000.0},
};
export const systemInstruction = `Show pairwise Pearson correlations in a triangular matrix with ellipses above, coefficients below, and each metric's ordered series on its own scale along the diagonal. It suits same-period operating, service and production measures. Give 2–6 distinct metrics with exact labels up to 18 characters, and 3–18 periods in supplied order with unique exact labels up to 15 characters. Give one observation for every metric and period pair with exact metric and period references and a finite value from -10,000,000,000 to 10,000,000,000. Each metric varies over the sample. Preserve supplied values and periods; never invent observations, convert unlike metrics to a common unit, impute missing values, or infer causation. ${presentationInstruction("that names the paired measures and observation window")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    metrics: { type: "array", minItems: 2, maxItems: 6, items: { type: "object", additionalProperties: false, properties: metricsFields, required: Object.keys(metricsFields) } },
    periods: { type: "array", minItems: 3, maxItems: 18, items: { type: "object", additionalProperties: false, properties: periodsFields, required: Object.keys(periodsFields) } },
    observations: { type: "array", minItems: 6, maxItems: 108, items: { type: "object", additionalProperties: false, properties: observationsFields, required: Object.keys(observationsFields) } },
  },
  required: ["metrics", "periods", "observations"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const metrics = requireList(input.metrics, "metrics", { min: 2, max: 6, noun: "metrics" }).map((item, i) => {
    const field = `metrics[${i}]`;
    requireKnownFields(item, field, metricsFields);
    return {
      label: requiredExactText(item.label, field + ".label", { max: 18 }),
    };
  });

  const periods = requireList(input.periods, "periods", { min: 3, max: 18, noun: "periods" }).map((item, i) => {
    const field = `periods[${i}]`;
    requireKnownFields(item, field, periodsFields);
    return {
      label: requiredExactText(item.label, field + ".label", { max: 15 }),
    };
  });

  const observations = requireList(input.observations, "observations", { min: 6, max: 108, noun: "observations" }).map((item, i) => {
    const field = `observations[${i}]`;
    requireKnownFields(item, field, observationsFields);
    return {
      metric: requiredExactText(item.metric, field + ".metric", { max: 18 }),
      period: requiredExactText(item.period, field + ".period", { max: 15 }),
      value: requiredNumber(item.value, field + ".value", { min: -10000000000.0, max: 10000000000.0 }),
    };
  });

  const metricLabels = new Set(metrics.map(({ label }) => label));
  const periodLabels = new Set(periods.map(({ label }) => label));
  if (metricLabels.size !== metrics.length || periodLabels.size !== periods.length) {
    throw new TypeError("Metric and period labels must be unique exact values within their respective lists");
  }
  const byMetric = new Map(metrics.map(({ label }) => [label, new Map()]));
  for (const { metric, period, value } of observations) {
    const series = byMetric.get(metric);
    if (!series || !periodLabels.has(period)) throw new TypeError("Each observation must name an exact supplied metric and period");
    if (series.has(period)) throw new TypeError(`Observation for ${metric} at ${period} appears more than once`);
    series.set(period, value);
  }
  for (const [metric, series] of byMetric) {
    if (series.size !== periods.length) throw new TypeError(`${metric} needs one observation per period`);
    if (new Set(series.values()).size < 2) throw new TypeError(`${metric} is constant, so its Pearson correlation is undefined`);
  }
  return { ...presentationText(input), metrics, periods, observations };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutKpiCorrelogram(parameters, measureText, options, localize);
  return { body: React.createElement(KpiCorrelogramBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
