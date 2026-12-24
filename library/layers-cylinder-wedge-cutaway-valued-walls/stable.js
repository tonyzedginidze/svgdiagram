import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, optionalUnit, requireDistinctText, requireKnownFields,
  requireList, requirePercentageTotal, requiredNumber, requiredText, sharesOf, sumAmounts,
} from "svgdiagram-ai/kit";
import { CylinderCutawayBody, MIN_LAYER_SHARE, layoutCylinderCutaway } from "./layers-cylinder-wedge-cutaway-valued-walls.jsx";

export const id = "layers-cylinder-wedge-cutaway-valued-walls";

const LIMITS = Object.freeze({ layers: { min: 3, max: 6 }, label: 28, description: 64, prefix: 3, suffix: 12, totalLabel: 24 });

export const systemInstruction = `Show one whole as nested layers of a single upright cylinder with a wedge cut out, so every layer shows in section: a solid core and the walls around it, each wall exactly as thick as that layer's share of the total, so the radius is the whole. Use it for a budget spread across the layers of defense in depth, effort across the rings of a product from core benefit to augmented offer, or headcount across the circles of an organization from the founders outward.
Give ${LIMITS.layers.min} to ${LIMITS.layers.max} layers from the innermost core to the outermost wall, each with a distinct label of 1 to ${LIMITS.label} characters, its positive value, and a description of 1 to ${LIMITS.description} characters saying specifically what that layer holds, using the request's facts and your own knowledge. All values share one unit and together make the whole; every layer is at least ${MIN_LAYER_SHARE * 100}% of the total so its wall stays visible. Give an optional prefix up to ${LIMITS.prefix} characters and suffix up to ${LIMITS.suffix} characters for that unit; when the suffix is %, the values total 100 and there is no prefix. Values come only from the request: never invent, rescale or round them, and never add a layer to complete a total. Give totalLabel, up to ${LIMITS.totalLabel} characters, naming what the whole cylinder adds up to, such as Security budget or Total headcount.
${presentationInstruction("that names the whole and what its layers are")}`;

const layerProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0, description: "This layer's positive amount in the shared unit, as supplied; its wall is this share of the radius." },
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
      throw new TypeError(`layers[${index}] "${layers[index].label}" is ${(share * 100).toFixed(1)}% of the total; every layer must be at least ${MIN_LAYER_SHARE * 100}% so its wall stays visible`);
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

export function render(parameters, { measureText, options: chosen, theme, label: localize = englishLabels }) {
  const layout = layoutCylinderCutaway(parameters, measureText, chosen, localize);
  return {
    body: React.createElement(CylinderCutawayBody, { layout, accent: chosen?.accent ?? theme.colors.accent }),
    width: layout.width, height: layout.height, text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
