import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, LOCATED_VALUE_PROPERTIES, STABLE_RESPONSE_PROPERTIES, locatedNodesInstruction, locatedNodesSchema, presentationInstruction, presentationText,
  requireKnownFields, validLocatedNodes, validLocatedValueLabels,
} from "svgdiagram-ai/kit";
import { PointMapBody, layoutPointMap } from "./map-point-proportional-circles.jsx";

export const id = "map-point-proportional-circles";

const LIMITS = Object.freeze({ nodes: [2, 10], value: 1000000000 });

export const systemInstruction = `Show one supplied amount at each of several places on a world map: every place is a circle centered on its exact position whose area is proportional to its value, named beside it with the value. Suits staff by office, customers by city, shipments by port or visitors by venue.
${locatedNodesInstruction(LIMITS)} A supplied zero is drawn as an empty ring, so give zero only when the request does. ${presentationInstruction("that names what is measured and where")}`;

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
  const layout = layoutPointMap(parameters, measureText, options, localize);
  return {
    body: React.createElement(PointMapBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
