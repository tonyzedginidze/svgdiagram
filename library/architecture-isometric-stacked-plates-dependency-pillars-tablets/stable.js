import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  NODE_ICON_INSTRUCTION,
  STABLE_RESPONSE_PROPERTIES,
  edgeSchema,
  nodeIds,
  nodeSchema,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredExactText,
  requiredText,
  validEdges,
  validNode,
} from "svgdiagram-ai/kit";
import { MAX_DEPENDENCIES, PlateStackBody, arrangeComponents, layoutPlateStack, spanLimit } from "./architecture-isometric-stacked-plates-dependency-pillars-tablets.jsx";

export const id = "architecture-isometric-stacked-plates-dependency-pillars-tablets";

const LIMITS = Object.freeze({ layers: [2, 4], perLayer: [1, 4], nodes: [3, 16], edges: [1, 16], layerLabel: 18, id: 24, label: 18, description: 22 });

export const systemInstruction = `Show a layered system as floating isometric plates stacked from top to bottom, one plate per layer, with each component a solid tablet standing on its layer's plate and each dependency a pillar dropping from a component straight down onto the component it relies on in the layer below: software layers (experience, services, data, platform), an operating model (strategy, operations, delivery teams), or a data stack (sources, pipelines, warehouse, reporting).
Give ${LIMITS.layers[0]} to ${LIMITS.layers[1]} layers from the top layer down to the foundation; each has a short label of up to ${LIMITS.layerLabel} characters.
Give ${LIMITS.nodes[0]} to ${LIMITS.nodes[1]} nodes, ${LIMITS.perLayer[0]} to ${LIMITS.perLayer[1]} per layer; each has a unique id of up to ${LIMITS.id} characters, a label naming the component (up to ${LIMITS.label} characters), an optional description of what it does or runs on (up to ${LIMITS.description} characters, such as Orders and payments or Postgres primary), one icon id, and layer, the label of its layer exactly as given.
Give ${LIMITS.edges[0]} to ${LIMITS.edges[1]} edges, each from a node to a node it depends on in the very next layer down, never inside one layer, upward or skipping a layer; keep one edge per pair. A node depends on at most ${MAX_DEPENDENCIES} nodes and supports at most ${MAX_DEPENDENCIES} nodes. Preserve every supplied node and dependency exactly. The renderer orders components within each layer so every dependency drops straight down; a dependency set with no drawable ordering remains unsupported, without deleting or redirecting edges.
Tablet and plate sizes are schematic. Never invent versions, counts, amounts or dates. ${presentationInstruction("that names the layered system")}
${NODE_ICON_INSTRUCTION}`;

const layerProperties = { label: { type: "string", minLength: 1, maxLength: LIMITS.layerLabel } };
const nodeItem = nodeSchema(LIMITS, { layer: { type: "string", minLength: 1, maxLength: LIMITS.layerLabel } });

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    layers: {
      type: "array",
      minItems: LIMITS.layers[0],
      maxItems: LIMITS.layers[1],
      items: { type: "object", additionalProperties: false, properties: layerProperties, required: ["label"] },
    },
    nodes: { type: "array", minItems: LIMITS.nodes[0], maxItems: LIMITS.nodes[1], items: { ...nodeItem, additionalProperties: false } },
    edges: { type: "array", minItems: LIMITS.edges[0], maxItems: LIMITS.edges[1], items: { ...edgeSchema(LIMITS), additionalProperties: false } },
  },
  required: ["layers", "nodes", "edges"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validLayeredNode(node, index, layerLabels) {
  const field = `nodes[${index}]`;
  requireObject(node, field);
  requireKnownFields(node, field, nodeItem.properties);
  const layer = requiredExactText(node.layer, `${field}.layer`, { max: LIMITS.layerLabel });
  if (!layerLabels.includes(layer)) throw new TypeError(`${field}.layer must be one of the layer labels: ${layerLabels.join(", ")}`);
  return { ...validNode(node, field, LIMITS), layer };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const layers = requireList(value.layers, "layers", { min: LIMITS.layers[0], max: LIMITS.layers[1], noun: "layers" }).map((layer, index) => {
    requireObject(layer, `layers[${index}]`);
    requireKnownFields(layer, `layers[${index}]`, layerProperties);
    return { label: requiredExactText(layer.label, `layers[${index}].label`, { max: LIMITS.layerLabel }) };
  });
  const layerLabels = layers.map((layer) => layer.label);
  requireDistinctText(layerLabels, "layer labels");
  const nodes = requireList(value.nodes, "nodes", { min: LIMITS.nodes[0], max: LIMITS.nodes[1], noun: "nodes" }).map((node, index) => validLayeredNode(node, index, layerLabels));
  requireList(value.edges, "edges", { min: LIMITS.edges[0], max: LIMITS.edges[1], noun: "edges" });
  value.edges.forEach((edge, index) => requireKnownFields(edge, `edges[${index}]`, responseSchema.properties.edges.items.properties));
  const edges = validEdges(value.edges, nodeIds(nodes), LIMITS);
  const members = layerLabels.map((label) => nodes.filter((node) => node.layer === label).map((node) => node.id));
  members.forEach((ids, index) => {
    if (ids.length < LIMITS.perLayer[0] || ids.length > LIMITS.perLayer[1]) throw new TypeError(`Layer ${layerLabels[index]} must hold ${LIMITS.perLayer[0]}–${LIMITS.perLayer[1]} nodes`);
  });
  const layerOf = new Map(nodes.map((node) => [node.id, layerLabels.indexOf(node.layer)]));
  edges.forEach((edge, index) => {
    if (layerOf.get(edge.to) !== layerOf.get(edge.from) + 1) {
      throw new TypeError(`edges[${index}] runs from ${edge.from} to ${edge.to}; every edge must run from a node to a node in the very next layer down`);
    }
  });
  for (const node of nodes) {
    for (const [end, role] of [["from", "depends on"], ["to", "supports"]]) {
      if (edges.filter((edge) => edge[end] === node.id).length > MAX_DEPENDENCIES) throw new TypeError(`Node ${node.id} ${role} more than ${MAX_DEPENDENCIES} nodes; a tablet can rest over or carry at most ${MAX_DEPENDENCIES} neighbors`);
    }
  }
  if (!arrangeComponents(members, edges, spanLimit(members))) {
    throw new TypeError("No order of the nodes inside their layers lets every dependency drop straight down: a node can rest over at most two side-by-side nodes in the layer below, so these exact dependencies cannot be drawn as vertical pillars");
  }
  return { ...presentationText(value), layers, nodes, edges };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutPlateStack(parameters, measureText, options);
  return {
    body: React.createElement(PlateStackBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
