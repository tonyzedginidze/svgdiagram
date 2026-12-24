import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, LOCATED_NODE_TEXT, LOCATED_VALUE_PROPERTIES, STABLE_RESPONSE_PROPERTIES, locatedNodesInstruction, locatedNodesSchema, presentationInstruction,
  presentationText, requireDistinctText, requireKnownFields, requiredNumber, requiredText, validLocatedNodes, validLocatedValueLabels,
} from "svgdiagram-ai/kit";
import { FlowMapBody, layoutFlowMap } from "./map-flow-hub-width-scaled-great-circle-bands.jsx";

export const id = "map-flow-hub-width-scaled-great-circle-bands";

const LIMITS = Object.freeze({ nodes: [2, 8], value: 1000000000 });

const hubProperties = {
  label: { type: "string", minLength: 1, maxLength: LOCATED_NODE_TEXT.label },
  latitude: { type: "number", minimum: -90, maximum: 90 },
  longitude: { type: "number", minimum: -180, maximum: 180 },
};

export const systemInstruction = `Show the amounts one origin sends to several places on a world map: a band runs from the hub along the great circle to each destination, exactly as wide as the supplied amount, so the widest band is the biggest flow. Suits exports from a port, shipments from a plant, flights from a hub or remittances from one country.
Give hub, the one origin, with a label of 1–${LOCATED_NODE_TEXT.label} characters and its latitude and longitude in decimal degrees. ${locatedNodesInstruction(LIMITS, "destination")} Every node is a destination of the hub and none is the hub itself; never add a flow the request does not give. ${presentationInstruction("that names what flows and from where")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...LOCATED_VALUE_PROPERTIES,
    hub: { type: "object", additionalProperties: false, properties: hubProperties, required: Object.keys(hubProperties) },
    nodes: locatedNodesSchema(LIMITS),
  },
  required: ["valueLabel", "unit", "hub", "nodes"],
};

export const options = {
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireKnownFields(value.hub, "hub", hubProperties);
  const hub = {
    label: requiredText(value.hub.label, "hub.label", { max: LOCATED_NODE_TEXT.label }),
    latitude: requiredNumber(value.hub.latitude, "hub.latitude", { min: -90, max: 90 }),
    longitude: requiredNumber(value.hub.longitude, "hub.longitude", { min: -180, max: 180 }),
  };
  const nodes = validLocatedNodes(value.nodes, LIMITS);
  requireDistinctText([hub.label, ...nodes.map((node) => node.label)], "the hub and destination labels");
  for (const node of nodes) {
    if (node.latitude === hub.latitude && node.longitude === hub.longitude) throw new TypeError(`${node.label} sits exactly on the hub; a flow needs two different places`);
  }
  return { ...presentationText(value), ...validLocatedValueLabels(value), hub, nodes };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFlowMap(parameters, measureText, options, localize);
  return {
    body: React.createElement(FlowMapBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
