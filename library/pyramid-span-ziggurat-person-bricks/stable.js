import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { SpanZigguratBody, layoutSpanZiggurat } from "./pyramid-span-ziggurat-person-bricks.jsx";

export const id = "pyramid-span-ziggurat-person-bricks";

const LIMITS = Object.freeze({ layers: { min: 4, max: 6 }, label: 24, unit: 20, valueLabel: 32, zoneLabel: 24, count: 216, span: 100 });

export const systemInstruction = `Show an ordered hierarchy whose levels fan out as a stepped ziggurat: one slab per layer from the top layer down to the front line at the base, each built from one brick per member with a common row limit, with exact counts shown beside each layer, with each managing layer's derived average span (members one layer down divided by members in the layer) on a gauge against a target range. Use for management layers and span of control, distribution tiers from one depot to hubs to stores, partner or franchise networks, or account teams from leads to representatives.
Give unit, the plural noun for what is counted (1 to ${LIMITS.unit} characters, such as people or stores); valueLabel, the name of the fan-out ratio shown on the gauges (1 to ${LIMITS.valueLabel} characters, such as Average span of control); zone, the supplied target range of that ratio, with label (1 to ${LIMITS.zoneLabel} characters, such as Target span), start and end, its lower and upper bounds (start above 0, end above start, at most ${LIMITS.span}); layers, ${LIMITS.layers.min} to ${LIMITS.layers.max} levels from the top layer first to the front line last, each with label naming the layer (1 to ${LIMITS.label} characters) and count, the supplied whole number of members in it (1 to ${LIMITS.count}). Each layer holds at least as many members as the layer above it. Use only supplied counts and target bounds; never invent or estimate them. Spans are derived from the counts.
${presentationInstruction("that names the hierarchy and what its spans show")}`;

const layerProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  count: { type: "integer", minimum: 1, maximum: LIMITS.count, description: "Supplied whole number of members in this layer." },
};

const zoneProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.zoneLabel },
  start: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.span, description: "Lowest span inside the target range." },
  end: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.span, description: "Highest span inside the target range; above start." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun for what is counted." },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel, description: "Name of the fan-out ratio on the gauges." },
    zone: { type: "object", additionalProperties: false, properties: zoneProperties, required: ["label", "start", "end"] },
    layers: {
      type: "array", minItems: LIMITS.layers.min, maxItems: LIMITS.layers.max, description: "Top layer first, front line last; counts never fall going down.",
      items: { type: "object", additionalProperties: false, properties: layerProperties, required: ["label", "count"] },
    },
  },
  required: ["unit", "valueLabel", "zone", "layers"],
};

export const options = {
  accent: { type: "color", label: "Layer accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validZone(value) {
  requireObject(value, "zone");
  requireKnownFields(value, "zone", zoneProperties);
  const start = requiredNumber(value.start, "zone.start", { min: Number.MIN_VALUE, max: LIMITS.span });
  const end = requiredNumber(value.end, "zone.end", { min: Number.MIN_VALUE, max: LIMITS.span });
  if (end <= start) throw new TypeError(`zone.end ${end} must be above zone.start ${start}`);
  return { label: requiredText(value.label, "zone.label", { max: LIMITS.zoneLabel }), start, end };
}

function validLayer(layer, index) {
  const path = `layers[${index}]`;
  requireObject(layer, path);
  requireKnownFields(layer, path, layerProperties);
  return { label: requiredText(layer.label, `${path}.label`, { max: LIMITS.label }), count: requiredNumber(layer.count, `${path}.count`, { min: 1, max: LIMITS.count, integer: true }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const layers = requireList(value.layers, "layers", { min: LIMITS.layers.min, max: LIMITS.layers.max, noun: "layers" }).map(validLayer);
  requireDistinctText(layers.map((layer) => layer.label), "layer labels");
  layers.slice(1).forEach((layer, index) => {
    if (layer.count < layers[index].count) throw new TypeError(`layers[${index + 1}].count ${layer.count} is below the ${layers[index].count} in the layer above; list layers from the top layer to the front line, each at least as large as the one above`);
  });
  return {
    ...presentationText(value),
    unit: requiredText(value.unit, "unit", { max: LIMITS.unit }),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    zone: validZone(value.zone),
    layers,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSpanZiggurat(parameters, measureText, options, localize);
  return { body: React.createElement(SpanZigguratBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
