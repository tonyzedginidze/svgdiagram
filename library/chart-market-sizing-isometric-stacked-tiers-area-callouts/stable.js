import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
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
import { StackedTiersBody, layoutStackedTiers } from "./chart-market-sizing-isometric-stacked-tiers-area-callouts.jsx";

export const id = "chart-market-sizing-isometric-stacked-tiers-area-callouts";

const LIMITS = Object.freeze({ layers: { min: 2, max: 4 }, label: 24, description: 100, valueLabel: 32, prefix: 3, suffix: 12 });

export const systemInstruction = `Show two to four nested sizes of one quantity, outermost first, as projected cylinder tiers stacked like a tiered cake: the largest level is the bottom tier and each smaller level stands on the one before it. Each tier's top-face area is exactly proportional to its amount and every tier has the same height, which carries no data. Suits total, serviceable and obtainable market (TAM, SAM, SOM), addressable users narrowing to reachable and converted users, a sales universe narrowing to qualified pipeline, or a total budget narrowing to allocated and spent. valueLabel, up to ${LIMITS.valueLabel} characters, names what the tiers measure in the request's language, such as Annual software spend. layers lists two to four levels from outermost to innermost; when the request names more levels, keep the ones that best show the narrowing, each with its own supplied amount, rather than merging levels. Each has a distinct label up to ${LIMITS.label} characters (such as TAM or Converted users), a positive value in the one common unit of every layer, never larger than the layer before it, and an optional description up to ${LIMITS.description} characters, one short line saying what the level counts, from the request's facts or a standard definition of the level. Optional prefix up to ${LIMITS.prefix} characters and suffix up to ${LIMITS.suffix} characters carry the supplied unit (prefix "$", suffix "B"); omit unknown units. Never invent amounts: every number comes from the request. ${presentationInstruction("that names the measured market or population")}`;

const layerProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0 },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    layers: {
      type: "array",
      minItems: LIMITS.layers.min,
      maxItems: LIMITS.layers.max,
      items: { type: "object", additionalProperties: false, properties: layerProperties, required: ["label", "value"] },
    },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
  },
  required: ["valueLabel", "layers"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validLayer(layer, index, previous) {
  const field = `layers[${index}]`;
  requireKnownFields(layer, field, layerProperties);
  const value = requiredNumber(layer.value, `${field}.value`, { min: 0 });
  if (value === 0) throw new TypeError(`${field}.value must be positive; a zero level has no tier to stand on the stack`);
  if (previous && value > previous.value) throw new TypeError(`${field}.value must not exceed the layer below's ${previous.value}; nested layers never grow upward`);
  const description = optionalText(layer.description, `${field}.description`, { max: LIMITS.description });
  return {
    label: requiredText(layer.label, `${field}.label`, { max: LIMITS.label }),
    value,
    ...(description !== undefined && { description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.layers, "layers", { ...LIMITS.layers, noun: "layers" });
  const layers = [];
  value.layers.forEach((layer, index) => layers.push(validLayer(layer, index, layers[index - 1])));
  requireDistinctText(layers.map((layer) => layer.label), "layers[].label");
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    layers,
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutStackedTiers(parameters, measureText, options, localize);
  return {
    body: React.createElement(StackedTiersBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
