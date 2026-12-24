import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields,
  requireList, requiredText,
} from "svgdiagram-ai/kit";
import { CoverageTowerBody, layoutCoverageTower } from "./layers-coverage-block-tower.jsx";

export const id = "layers-coverage-block-tower";

const LIMITS = Object.freeze({ layers: { min: 3, max: 6 }, holders: { min: 1, max: 3 }, label: 24, holder: 12 });
const layerFields = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  holders: {
    type: "array", minItems: LIMITS.holders.min, maxItems: LIMITS.holders.max,
    items: { type: "string", minLength: 1, maxLength: LIMITS.holder },
  },
};

export const systemInstruction = `Show how many holders can cover each capability as a tower of crossed block layers: one layer per capability, one block per holder, with layers held by a single block marked. Use it for skills across a team, suppliers per component, on-call cover per service, or approvers per decision. Give ${LIMITS.layers.min} to ${LIMITS.layers.max} layers from the top of the tower down. Each layer has a label up to ${LIMITS.label} characters naming the capability, part or duty, and ${LIMITS.holders.min} to ${LIMITS.holders.max} holders, each a short name up to ${LIMITS.holder} characters for a person, supplier or system that can cover it. Copy holders only from the request: never add a holder to fill a layer, and keep a layer with one holder as one. Layer labels differ from each other, and a holder appears once within a layer. ${presentationInstruction("that names the capabilities and who covers them")}`;

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    layers: {
      type: "array", minItems: LIMITS.layers.min, maxItems: LIMITS.layers.max,
      items: { type: "object", additionalProperties: false, properties: layerFields, required: Object.keys(layerFields) },
    },
  },
  required: ["layers"],
};

export const options = { accent: { type: "color", label: "Accent", optional: true }, typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const layers = requireList(input.layers, "layers", { ...LIMITS.layers, noun: "layers" }).map((layer, index) => {
    const field = `layers[${index}]`;
    requireKnownFields(layer, field, layerFields);
    const holders = requireList(layer.holders, `${field}.holders`, { ...LIMITS.holders, noun: "holders" })
      .map((holder, position) => requiredText(holder, `${field}.holders[${position}]`, { max: LIMITS.holder }));
    requireDistinctText(holders, `${field}.holders`);
    return { label: requiredText(layer.label, `${field}.label`, { max: LIMITS.label }), holders };
  });
  requireDistinctText(layers.map(({ label }) => label), "layers labels");
  return { ...presentationText(input), layers };
}

export function render(parameters, { measureText, options: chosen, label: localize = englishLabels }) {
  const layout = layoutCoverageTower(parameters, measureText, chosen, localize);
  return {
    body: React.createElement(CoverageTowerBody, { layout, options: chosen }),
    width: layout.width, height: layout.height, text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
