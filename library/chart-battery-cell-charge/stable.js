import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { BatteryCellsBody, layoutBatteryCells } from "./chart-battery-cell-charge.jsx";

export const id = "chart-battery-cell-charge";

const LIMITS = Object.freeze({ metrics: { min: 2, max: 5 }, title: 28, description: 90 });

export const systemInstruction = `Show ${LIMITS.metrics.min} to ${LIMITS.metrics.max} percentages as batteries stacked on one shared scale: each battery has ten cells of ten percent, lit left to right so the full cells and the lit share of the next cell are exactly its percentage, with the value beside it and the metric's title and description. Use for capacity used or remaining, budget spent, progress toward a goal, utilization, adoption, or any set of percentages of one theme where charge or capacity is the idea.
Give the metrics in the order supplied, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying what was measured, and value, the supplied percentage from 0 to 100 (67 means 67%). Use only supplied values; never invent or round them.
${presentationInstruction("that names what was measured")}`;

const metricProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  value: { type: "number", minimum: 0, maximum: 100, description: "Supplied percentage from 0 to 100: 67 means 67%, six full cells and 0.7 of the seventh." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    metrics: { type: "array", minItems: LIMITS.metrics.min, maxItems: LIMITS.metrics.max, items: { type: "object", additionalProperties: false, properties: metricProperties, required: ["title", "description", "value"] } },
  },
  required: ["metrics"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validMetric(metric, index) {
  const path = `metrics[${index}]`;
  requireKnownFields(metric, path, metricProperties);
  return {
    title: requiredText(metric.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(metric.description, `${path}.description`, { max: LIMITS.description }),
    value: requiredNumber(metric.value, `${path}.value`, { min: 0, max: 100 }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const metrics = requireList(value.metrics, "metrics", { ...LIMITS.metrics, noun: "metrics" }).map(validMetric);
  requireDistinctText(metrics.map((metric) => metric.title), "metric titles");
  return { ...presentationText(value), metrics };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBatteryCells(parameters, measureText, options, localize);
  return { body: React.createElement(BatteryCellsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
