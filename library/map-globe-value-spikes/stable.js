import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, LOCATED_VALUE_PROPERTIES, STABLE_RESPONSE_PROPERTIES, locatedNodesInstruction, locatedNodesSchema, presentationInstruction, presentationText,
  requireKnownFields, validLocatedNodes, validLocatedValueLabels,
} from "svgdiagram-ai/kit";
import { SpikeGlobeBody, layoutSpikeGlobe } from "./map-globe-value-spikes.jsx";

export const id = "map-globe-value-spikes";

const LIMITS = Object.freeze({ nodes: [2, 9], value: 1000000000 });

export const systemInstruction = `Show one supplied amount at each of several places on a globe: at every place stands an upright spike whose height is proportional to its value, labeled at its tip, so the largest values tower over the rest. The globe turns to face the places, so they must all lie on one side of the world. Suits capacity by site, revenue by city, users by metro or emissions by plant.
${locatedNodesInstruction(LIMITS)} A supplied zero is drawn as a dot without a spike, so give zero only when the request does. ${presentationInstruction("that names what is measured and where")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...LOCATED_VALUE_PROPERTIES, nodes: locatedNodesSchema(LIMITS) },
  required: ["valueLabel", "unit", "nodes"],
};

export const options = {
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  return { ...presentationText(value), ...validLocatedValueLabels(value), nodes: validLocatedNodes(value.nodes, LIMITS) };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSpikeGlobe(parameters, measureText, options, localize);
  return {
    body: React.createElement(SpikeGlobeBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
