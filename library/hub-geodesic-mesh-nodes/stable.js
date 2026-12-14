import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { GeodesicMeshNodesBody, layoutGeodesicMeshNodes } from "./hub-geodesic-mesh-nodes.jsx";

export const id = "hub-geodesic-mesh-nodes";

const LIMITS = Object.freeze({
  nodes: [4, 7],
  hubLabel: 20,
  title: 24,
  description: 84,
});

export const systemInstruction = `Show a central hub embedded inside a triangulated geodesic wireframe network surrounded by ${LIMITS.nodes[0]}–${LIMITS.nodes[1]} numbered outer nodes, each paired with a balanced side detail card. It suits partner ecosystems, distribution networks, service meshes, stakeholder maps, and interconnected capability hubs. hub holds the central core with label (short 1–2 word title inside the hub medallion, up to ${LIMITS.hubLabel} characters) and icon (a Tabler icon such as tabler:network, tabler:topology-star-3, or tabler:world). nodes holds ${LIMITS.nodes[0]}–${LIMITS.nodes[1]} outer network nodes ordered clockwise starting from top-right, each with title (up to ${LIMITS.title} characters) and description (concise explanation on the paired side card, up to ${LIMITS.description} characters). Node numbers (1, 2, ...) derive automatically; do not prefix titles with numbers. Never invent numbers or percentages not in the request. ${presentationInstruction("that names the network hub")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const hubSchema = {
  type: "object",
  properties: {
    label: textSchema(LIMITS.hubLabel),
    icon: textSchema(48),
  },
  required: ["label", "icon"],
  additionalProperties: false,
};

const nodeSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.title),
    description: textSchema(LIMITS.description),
  },
  required: ["title", "description"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: hubSchema,
    nodes: { type: "array", items: nodeSchema, minItems: LIMITS.nodes[0], maxItems: LIMITS.nodes[1] },
  },
  required: ["hub", "nodes"],
  additionalProperties: false,
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);

  requireObject(v.hub, "hub");
  requireKnownFields(v.hub, "hub", hubSchema.properties);
  const hub = {
    label: requiredText(v.hub.label, "hub.label", { max: LIMITS.hubLabel }),
    icon: requiredIcon(v.hub.icon, "hub.icon"),
  };

  requireList(v.nodes, "nodes", { min: LIMITS.nodes[0], max: LIMITS.nodes[1], noun: "network nodes" });
  const nodes = v.nodes.map((node, index) => {
    const field = `nodes[${index}]`;
    requireObject(node, field);
    requireKnownFields(node, field, nodeSchema.properties);
    return {
      title: requiredText(node.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(node.description, `${field}.description`, { max: LIMITS.description }),
    };
  });

  requireDistinctText(nodes.map((n) => n.title), "nodes.title");

  return {
    ...presentationText(v),
    hub,
    nodes,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutGeodesicMeshNodes(parameters, measureText, renderOptions);
  return {
    body: React.createElement(GeodesicMeshNodesBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
