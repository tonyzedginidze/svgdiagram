import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, optionalUnit, requireDistinctText, requireKnownFields,
  requireList, requirePercentageTotal, requiredNumber, requiredText, sharesOf, sumAmounts,
} from "svgdiagram-ai/kit";
import { LaminateBody, MIN_LAYER_SHARE, layoutLaminate } from "./layers-laminate-peeling-sheets-valued-thickness.jsx";

export const id = "layers-laminate-peeling-sheets-valued-thickness";

const LIMITS = Object.freeze({ layers: { min: 3, max: 8 }, label: 28, description: 64, prefix: 3, suffix: 12, totalLabel: 24 });

export const systemInstruction = `Show one whole as the layers of a single laminate: solid sheets stacked from a base upward, each sheet exactly as thick as that layer's share of the total, with the lower sheets bonded flat and the upper sheets peeling up on curls so each one's surface and edge show. Use it for product layers from the interface over services down to data, a security stack from the user edge down to infrastructure, a cost build-up from materials to margin, or a brand architecture from campaigns down to the master brand.
Give ${LIMITS.layers.min} to ${LIMITS.layers.max} layers from the top sheet down to the base, each with a distinct label of 1 to ${LIMITS.label} characters, its positive value, and a description of 1 to ${LIMITS.description} characters saying specifically what that layer holds, using the request's facts and your own knowledge. All values share one unit and together make the whole; every layer is at least ${MIN_LAYER_SHARE * 100}% of the total so its sheet stays visible. Give an optional prefix up to ${LIMITS.prefix} characters and suffix up to ${LIMITS.suffix} characters for that unit; when the suffix is %, the values total 100 and there is no prefix. Values come only from the request: never invent, rescale or round them, and never add a layer to complete a total. Give totalLabel, up to ${LIMITS.totalLabel} characters, naming what the whole stack adds up to, such as Platform budget or Unit cost.
${presentationInstruction("that names the whole and what its layers are")}`;

const layerProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0, description: "This layer's positive amount in the shared unit, as supplied; its sheet is this share of the stack's height." },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    layers: {
      type: "array", minItems: LIMITS.layers.min, maxItems: LIMITS.layers.max,
      items: { type: "object", additionalProperties: false, properties: layerProperties, required: ["label", "value", "description"] },
    },
    prefix: { type: "string", maxLength: LIMITS.prefix },
    suffix: { type: "string", maxLength: LIMITS.suffix },
    totalLabel: { type: "string", minLength: 1, maxLength: LIMITS.totalLabel },
  },
  required: ["layers", "totalLabel"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  colors: DESIGN_STYLE_OPTIONS.colors,
  typography: DESIGN_STYLE_OPTIONS.typography,
};

function validLayer(layer, index) {
  const path = `layers[${index}]`;
  requireKnownFields(layer, path, layerProperties);
  return {
    label: requiredText(layer.label, `${path}.label`, { max: LIMITS.label }),
    value: requiredNumber(layer.value, `${path}.value`, { min: Number.MIN_VALUE }),
    description: requiredText(layer.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const layers = requireList(input.layers, "layers", { ...LIMITS.layers, noun: "layers" }).map(validLayer);
  requireDistinctText(layers.map(({ label }) => label), "layer labels");
  const values = layers.map(({ value }) => value);
  requiredNumber(sumAmounts(values), "layers total");
  sharesOf(values).forEach((share, index) => {
    if (share < MIN_LAYER_SHARE) {
      throw new TypeError(`layers[${index}] "${layers[index].label}" is ${(share * 100).toFixed(1)}% of the total; every layer must be at least ${MIN_LAYER_SHARE * 100}% so its sheet stays visible`);
    }
  });
  const prefix = optionalUnit(input.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(input.suffix, "suffix", { max: LIMITS.suffix });
  if (suffix === "%") {
    if (prefix !== undefined) throw new TypeError("Percentage layers cannot have a prefix");
    requirePercentageTotal(values, "layers");
  }
  const totalLabel = requiredText(input.totalLabel, "totalLabel", { max: LIMITS.totalLabel });
  return { ...presentationText(input), layers, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), totalLabel };
}

export function render(parameters, { measureText, options: chosen = {}, label: localize = englishLabels }) {
  const layout = layoutLaminate(parameters, measureText, chosen, localize);
  return {
    body: React.createElement(LaminateBody, { layout, options: chosen }),
    width: layout.width, height: layout.height, text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
