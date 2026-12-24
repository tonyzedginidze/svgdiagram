import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { HOLD, TruckLoadBody, layoutTruckLoads } from "./chart-truck-load-capacity.jsx";

export const id = "chart-truck-load-capacity";

const LIMITS = Object.freeze({ metrics: { min: 3, max: 5 }, title: 28, description: 72, unit: 16, capacity: 1000000 });
const MIN_SHARE_PERCENT = HOLD.minShare * 100;

export const systemInstruction = `Show ${LIMITS.metrics.min} to ${LIMITS.metrics.max} resources as trucks on one shared scale: each truck's cargo hold is exactly as long as its capacity, divided into equal cargo cells, and loaded from the cab end to exactly its supplied load, with the derived utilisation beside it. Use for pallets per route or vehicle, story points committed per team against capacity, seats sold per flight, beds occupied per ward, or any set of whole-unit loads against their own capacities where running full or half empty is the idea.
Give unit, up to ${LIMITS.unit} characters, the plural noun every load and capacity counts, such as pallets, seats or story points. Give the metrics in the order supplied, each with a title of 1 to ${LIMITS.title} characters naming the route, vehicle, team or site, a description of 1 to ${LIMITS.description} characters saying what it is or what was measured, capacity, the supplied whole number of units it can hold (1 to ${LIMITS.capacity}), and value, the supplied whole number of units loaded, from 0 up to its capacity. Every capacity must be at least ${MIN_SHARE_PERCENT}% of the largest one. Utilisation is derived from value and capacity. Use only supplied numbers; never invent, round or rescale them.
${presentationInstruction("that names the resources and what fills them")}`;

const metricProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  capacity: { type: "integer", minimum: 1, maximum: LIMITS.capacity, description: "Supplied whole number of units the resource can hold; its hold length on the shared scale." },
  value: { type: "integer", minimum: 0, maximum: LIMITS.capacity, description: "Supplied whole number of units loaded, at most the capacity: 31 of 33 fills 31 units of the hold." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun the loads and capacities count, such as pallets." },
    metrics: { type: "array", minItems: LIMITS.metrics.min, maxItems: LIMITS.metrics.max, items: { type: "object", additionalProperties: false, properties: metricProperties, required: ["title", "description", "capacity", "value"] } },
  },
  required: ["unit", "metrics"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Cargo accent", optional: true },
};

function validMetric(metric, index) {
  const path = `metrics[${index}]`;
  requireObject(metric, path);
  requireKnownFields(metric, path, metricProperties);
  const capacity = requiredNumber(metric.capacity, `${path}.capacity`, { min: 1, max: LIMITS.capacity, integer: true });
  return {
    title: requiredText(metric.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(metric.description, `${path}.description`, { max: LIMITS.description }),
    capacity,
    value: requiredNumber(metric.value, `${path}.value`, { min: 0, max: capacity, integer: true }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const unit = requiredText(value.unit, "unit", { max: LIMITS.unit });
  const metrics = requireList(value.metrics, "metrics", { ...LIMITS.metrics, noun: "metrics" }).map(validMetric);
  requireDistinctText(metrics.map((metric) => metric.title), "metric titles");
  const largest = Math.max(...metrics.map((metric) => metric.capacity));
  metrics.forEach((metric, index) => {
    if (metric.capacity * 100 < largest * MIN_SHARE_PERCENT) {
      throw new TypeError(`metrics[${index}].capacity ${metric.capacity} is under ${MIN_SHARE_PERCENT}% of the largest capacity ${largest}; every hold is drawn to one scale, so give capacities within that range`);
    }
  });
  return { ...presentationText(value), unit, metrics };
}

export function render(parameters, { measureText, options, theme, label: localize = englishLabels }) {
  const layout = layoutTruckLoads(parameters, measureText, options, localize);
  return { body: React.createElement(TruckLoadBody, { layout, options: { ...options, accent: options.accent ?? theme.colors.accent } }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
