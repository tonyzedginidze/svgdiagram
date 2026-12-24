import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  DESIGN_STYLE_OPTIONS,
  presentationText,
  presentationInstruction,
  requireObject,
  requireList,
  requiredText,
  optionalText,
  optionalUnit,
  requiredNumber,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import { layoutMarketSizing, MarketSizingBody } from "./chart-market-sizing-nested-area-circles-callouts.jsx";

export const id = "chart-market-sizing-nested-area-circles-callouts";

const LIMITS = Object.freeze({ layers: { min: 2, max: 4 }, label: 24, description: 100, valueLabel: 32, prefix: 3, suffix: 12 });

export const systemInstruction = `Show two to four nested sizes of one quantity, outermost first, where each level is a subset of the one before: total, serviceable and obtainable market (TAM, SAM, SOM), addressable users narrowing to a target segment, a sales universe narrowing to qualified pipeline, or a budget envelope narrowing to committed spend. Each circle's area is proportional to its amount, and each callout shows the level's share of the outermost amount. valueLabel, up to ${LIMITS.valueLabel} characters, names what the circles measure in the request's language, such as Annual software spend. layers lists two to four levels from outermost to innermost; when the request names more levels, keep the ones that best show the narrowing, each with its own supplied amount, rather than merging levels. Each has a distinct label up to ${LIMITS.label} characters (such as TAM or Target segment), a value in the one common unit of every layer, never larger than the layer before it, and an optional description up to ${LIMITS.description} characters saying what the level counts, from the request's facts or a standard definition of the level. The outermost value is positive; an inner value may be zero when the request says so. Optional prefix up to ${LIMITS.prefix} characters and suffix up to ${LIMITS.suffix} characters carry the supplied unit (prefix "$", suffix "B"); omit unknown units. Never invent amounts: every number comes from the request. ${presentationInstruction("that names the measured market or population")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    layers: {
      type: "array",
      minItems: LIMITS.layers.min,
      maxItems: LIMITS.layers.max,
      items: {
        type: "object",
        properties: {
          label: { type: "string", minLength: 1, maxLength: LIMITS.label },
          value: { type: "number", minimum: 0 },
          description: { type: "string", minLength: 1, maxLength: LIMITS.description },
        },
        required: ["label", "value"],
      },
    },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
  },
  required: ["valueLabel", "layers"],
};

export const options = {
  ...Object.fromEntries(["cardShape", "cardFill", "borderWeight", "shadow", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validLayer(layer, index, previous) {
  const field = `layers[${index}]`;
  requireObject(layer, field);
  const value = requiredNumber(layer.value, `${field}.value`, { min: 0 });
  if (!previous && value === 0) throw new TypeError(`${field}.value must be positive; the outermost level is the whole every share is taken of`);
  if (previous && value > previous.value) throw new TypeError(`${field}.value must not exceed the enclosing layer's ${previous.value}; nested layers never grow inward`);
  const description = optionalText(layer.description, `${field}.description`, { max: LIMITS.description });
  return {
    label: requiredText(layer.label, `${field}.label`, { max: LIMITS.label }),
    value,
    ...(description !== undefined && { description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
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
  const layout = layoutMarketSizing(parameters, measureText, options, localize);
  return {
    body: React.createElement(MarketSizingBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
