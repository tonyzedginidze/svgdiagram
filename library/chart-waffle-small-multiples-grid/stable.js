import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { WaffleSmallMultiplesBody, layoutWaffleSmallMultiples } from "./chart-waffle-small-multiples-grid.jsx";

export const id = "chart-waffle-small-multiples-grid";

const LIMITS = Object.freeze({
  metrics: [3, 4],
  label: 24,
  description: 96,
});

export const systemInstruction = `Compare ${LIMITS.metrics[0]}–${LIMITS.metrics[1]} independent whole-percentage shares (0–100%) as side-by-side 100-cell waffle panels, each showing one beveled unit tile per percentage point inside a 10×10 tray with its headline percentage above and caption below. It suits workflow self-service rates, survey agreement shares, regional adoption benchmarks, and compliance completion rates. metrics holds ${LIMITS.metrics[0]}–${LIMITS.metrics[1]} items from left to right. Each metric has label (up to ${LIMITS.label} characters), description (concise context up to ${LIMITS.description} characters), and count (an exact integer from 0 to 100 representing filled cells out of 100, where 67 means 67%; never invent numbers or pass decimals). ${presentationInstruction("that names what the percentage panels compare")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const metricSchema = {
  type: "object",
  properties: {
    label: textSchema(LIMITS.label),
    description: textSchema(LIMITS.description),
    count: { type: "integer", minimum: 0, maximum: 100, description: "Whole-number percentage from 0 to 100 (exact filled cells out of 100)." },
  },
  required: ["label", "description", "count"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    metrics: { type: "array", items: metricSchema, minItems: LIMITS.metrics[0], maxItems: LIMITS.metrics[1] },
  },
  required: ["metrics"],
  additionalProperties: false,
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);
  requireList(v.metrics, "metrics", { min: LIMITS.metrics[0], max: LIMITS.metrics[1], noun: "waffle panels" });
  const metrics = v.metrics.map((metric, index) => {
    const field = `metrics[${index}]`;
    requireObject(metric, field);
    requireKnownFields(metric, field, metricSchema.properties);
    return {
      label: requiredText(metric.label, `${field}.label`, { max: LIMITS.label }),
      description: requiredText(metric.description, `${field}.description`, { max: LIMITS.description }),
      count: requiredNumber(metric.count, `${field}.count`, { min: 0, max: 100, integer: true }),
    };
  });
  requireDistinctText(metrics.map((metric) => metric.label), "metrics.label");
  return {
    ...presentationText(v),
    metrics,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutWaffleSmallMultiples(parameters, measureText, renderOptions, localize);
  return {
    body: React.createElement(WaffleSmallMultiplesBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
