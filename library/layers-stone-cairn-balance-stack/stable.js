import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { StoneCairnBody, layoutStoneCairn } from "./layers-stone-cairn-balance-stack.jsx";

export const id = "layers-stone-cairn-balance-stack";

const LIMITS = Object.freeze({ layers: { min: 4, max: 8 }, label: 26, valueLabel: 24, side: 20, prefix: 3, suffix: 8, lean: 100 });

export const systemInstruction = `Show how a stack of dependent layers balances as a cairn: ${LIMITS.layers.min} to ${LIMITS.layers.max} rounded stones stacked on a rock, the first layer at the bottom, each stone's footprint area to scale with its amount and each stone above the first shifted sideways from the one beneath by its lean. A plumb line hangs from the derived weighted centre of the stones above the base onto a gauge between the base stone's edges, showing how far the load has drifted toward one side and whether it passes the edge. Use for platform layers leaning toward vendors or in-house builds, a portfolio stacked on one core offer leaning toward new or existing customers, or commitments on a funding base leaning toward short or long term.
Give valueLabel (1 to ${LIMITS.valueLabel} characters) naming what the amounts measure, such as Engineering load, the currency prefix (up to ${LIMITS.prefix} characters, such as $) and the unit or magnitude suffix (up to ${LIMITS.suffix} characters, such as FTE or M) when applicable.
Give leftLabel and rightLabel (1 to ${LIMITS.side} characters each) naming what a lean to the left and to the right means, such as Built in-house and Third-party vendors.
Give the layers from the bottom (the base) to the top, each with a label of 1 to ${LIMITS.label} characters and value, its supplied positive amount. Every layer except the first gives leanPercentage, from -${LIMITS.lean} to ${LIMITS.lean}: how far its centre sits from the centre of the layer beneath, as a percentage of that layer's half-width, negative toward leftLabel and positive toward rightLabel (a layer whose centre sits halfway to the right edge of the one beneath has leanPercentage 50). The first layer gives no leanPercentage.
Every amount and lean comes from the request; never invent, estimate or round them.
${presentationInstruction("that names the stack being balanced")}`;

const layerProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0, description: "Supplied positive amount; the stone's footprint area is drawn to scale with it and it pulls the load centre." },
  leanPercentage: {
    type: "number", minimum: -LIMITS.lean, maximum: LIMITS.lean,
    description: `Sideways offset of this layer's centre from the centre of the layer beneath, as a percentage of that layer's half-width: -${LIMITS.lean} is its left edge, ${LIMITS.lean} its right edge. Omitted on the first layer only.`,
  },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    prefix: { type: "string", maxLength: LIMITS.prefix },
    suffix: { type: "string", maxLength: LIMITS.suffix },
    leftLabel: { type: "string", minLength: 1, maxLength: LIMITS.side },
    rightLabel: { type: "string", minLength: 1, maxLength: LIMITS.side },
    layers: {
      type: "array", minItems: LIMITS.layers.min, maxItems: LIMITS.layers.max,
      items: { type: "object", additionalProperties: false, properties: layerProperties, required: ["label", "value"] },
    },
  },
  required: ["valueLabel", "leftLabel", "rightLabel", "layers"],
};

export const options = {
  accent: { type: "color", label: "Plumb line accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validLayer(layer, index) {
  const path = `layers[${index}]`;
  requireObject(layer, path);
  requireKnownFields(layer, path, layerProperties);
  const value = requiredNumber(layer.value, `${path}.value`, { min: 0 });
  if (value <= 0) throw new TypeError(`${path}.value must be above 0`);
  const valid = { label: requiredText(layer.label, `${path}.label`, { max: LIMITS.label }), value };
  if (index === 0) {
    if (layer.leanPercentage !== undefined) throw new TypeError("layers[0] is the base and takes no leanPercentage");
    return valid;
  }
  if (layer.leanPercentage === undefined) throw new TypeError(`${path}.leanPercentage is required on every layer above the base`);
  return { ...valid, leanPercentage: requiredNumber(layer.leanPercentage, `${path}.leanPercentage`, { min: -LIMITS.lean, max: LIMITS.lean }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const layers = requireList(value.layers, "layers", { ...LIMITS.layers, noun: "layers" }).map(validLayer);
  requireDistinctText(layers.map((layer) => layer.label), "layer labels");
  const leftLabel = requiredText(value.leftLabel, "leftLabel", { max: LIMITS.side });
  const rightLabel = requiredText(value.rightLabel, "rightLabel", { max: LIMITS.side });
  requireDistinctText([leftLabel, rightLabel], "side labels");
  return {
    ...presentationText(value),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }),
    leftLabel, rightLabel, layers,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutStoneCairn(parameters, measureText, options, localize);
  return { body: React.createElement(StoneCairnBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
