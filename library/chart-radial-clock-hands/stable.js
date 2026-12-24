import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  PILL,
  STABLE_RESPONSE_PROPERTIES,
  amountFormatter,
  optionalText,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { RadialClockBody, layoutRadialClock } from "./chart-radial-clock-hands.jsx";

export const id = "chart-radial-clock-hands";

const LIMITS = Object.freeze({
  metrics: { min: 3, max: 6 },
  label: 24,
  description: 96,
  unit: 8,
});

export const systemInstruction = `Show three to six supplied nonnegative metrics on one shared radial clock dial, where each metric owns an angular sector and its tapered watch hand's radial length from the central zero hub encodes its exact quantitative value against concentric scale rings, with color-coded sector dot rings, rim value pills and flanking left and right callout blocks. Suits regional quota attainment, service reliability or SLA compliance, customer satisfaction dimensions, product health indices or budget utilization sharing one unit. Give metrics in their supplied order, each with a distinct label of 1–${LIMITS.label} characters, a finite nonnegative value, and an optional concise description of 1–${LIMITS.description} characters. Optional unit of 1–${LIMITS.unit} characters names the shared unit or symbol (such as %, pts or ms). Optional maximum sets a supplied shared upper bound of the scale (such as 100 for a 0–100 scale) and must be at least as large as every supplied value. Never invent metrics, values, maximums, units or descriptions. ${presentationInstruction("that names the scorecard or dimensions being compared")}`;

const metricProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", minimum: 0 },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    maximum: { type: "number", exclusiveMinimum: 0 },
    metrics: {
      type: "array",
      minItems: LIMITS.metrics.min,
      maxItems: LIMITS.metrics.max,
      items: {
        type: "object",
        additionalProperties: false,
        properties: metricProperties,
        required: ["label", "value"],
      },
    },
  },
  required: ["metrics"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  colors: { ...DESIGN_STYLE_OPTIONS.colors, default: "palette" },
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

function validMetric(metric, index) {
  const field = `metrics[${index}]`;
  requireObject(metric, field);
  requireKnownFields(metric, field, metricProperties);
  const label = requiredText(metric.label, `${field}.label`, { max: LIMITS.label });
  const value = requiredNumber(metric.value, `${field}.value`, { min: 0 });
  const description = optionalText(metric.description, `${field}.description`, { max: LIMITS.description });
  return { label, value, ...(description !== undefined && { description }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  let maximum;
  if (value.maximum !== undefined) {
    maximum = requiredNumber(value.maximum, "maximum", { min: 0 });
    if (maximum === 0) throw new TypeError("maximum must be greater than zero");
  }
  const metrics = requireList(value.metrics, "metrics", { ...LIMITS.metrics, noun: "metrics" }).map(validMetric);
  requireDistinctText(metrics.map((metric) => metric.label), "metric labels");
  if (maximum !== undefined) {
    const exceeding = metrics.findIndex((metric) => metric.value > maximum);
    if (exceeding !== -1) {
      throw new TypeError(`metrics[${exceeding}].value (${metrics[exceeding].value}) exceeds maximum (${maximum})`);
    }
  }
  const format = amountFormatter(
    [...metrics.map((metric) => metric.value), ...(maximum !== undefined ? [maximum] : [])],
    { suffix: unit || "" },
  );
  metrics.forEach((metric, index) => {
    const formatted = format(metric.value);
    if (formatted.length > PILL.maxLength) {
      throw new TypeError(`Formatted value "${formatted}" for metrics[${index}] exceeds ${PILL.maxLength} characters`);
    }
  });
  return {
    ...presentationText(value),
    ...(unit !== undefined && { unit }),
    ...(maximum !== undefined && { maximum }),
    metrics,
  };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRadialClock(chart, measureText, options, localize);
  return {
    body: React.createElement(RadialClockBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
