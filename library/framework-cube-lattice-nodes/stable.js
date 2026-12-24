import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireConnectedGraph, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredExactText, requiredText, validEdges,
} from "svgdiagram-ai/kit";
import { CORNERS, CubeLatticeBody, layoutCubeLattice, latticeNeighbours } from "./framework-cube-lattice-nodes.jsx";

export const id = "framework-cube-lattice-nodes";

const LIMITS = Object.freeze({ layers: 2, nodes: CORNERS * 2, edges: { min: CORNERS * 2 - 1, max: CORNERS * 3 }, layerLabel: 20, label: 26, description: 80 });

export const systemInstruction = `Show two layers of ${CORNERS} parts each as ${LIMITS.nodes} numbered cubes at the corners of a cube frame, one layer on top and one beneath, with every link a rod along a frame edge between neighbouring cubes. Use for strategic capabilities over the operational capabilities that deliver them, leadership roles over their delivery teams, product services over the data stores behind them, or regional hubs over their local partners.
Give exactly ${LIMITS.layers} layers, the top layer first, each with a label of up to ${LIMITS.layerLabel} characters naming the group.
Give exactly ${LIMITS.nodes} nodes, ${CORNERS} in each layer. Each has a unique label of up to ${LIMITS.label} characters naming the part, a description of up to ${LIMITS.description} characters saying specifically what it does in the structure, and layer, the label of its layer exactly as given. List each layer's nodes in order around its square, so consecutive nodes and the last and first are neighbours, and list the bottom layer in the same order as the top so each bottom node sits directly under the top node it pairs with. Nodes are numbered in the order given.
Give ${LIMITS.edges.min} to ${LIMITS.edges.max} edges, each joining two node labels exactly as given: two neighbours in one layer, or a top node and the bottom node under it. Keep one edge per pair, connect every node, and include only links the request supports; never invent numbers, strengths or ranks. Cube positions are schematic.
${presentationInstruction("that names the structure the two layers form")}`;

const layerProperties = { label: { type: "string", minLength: 1, maxLength: LIMITS.layerLabel } };
const nodeProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  layer: { type: "string", minLength: 1, maxLength: LIMITS.layerLabel },
};
const edgeProperties = {
  from: { type: "string", minLength: 1, maxLength: LIMITS.label },
  to: { type: "string", minLength: 1, maxLength: LIMITS.label },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    layers: {
      type: "array", minItems: LIMITS.layers, maxItems: LIMITS.layers,
      items: { type: "object", additionalProperties: false, properties: layerProperties, required: ["label"] },
    },
    nodes: {
      type: "array", minItems: LIMITS.nodes, maxItems: LIMITS.nodes,
      items: { type: "object", additionalProperties: false, properties: nodeProperties, required: ["label", "description", "layer"] },
    },
    edges: {
      type: "array", minItems: LIMITS.edges.min, maxItems: LIMITS.edges.max,
      items: { type: "object", additionalProperties: false, properties: edgeProperties, required: ["from", "to"] },
    },
  },
  required: ["layers", "nodes", "edges"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validLayer(layer, index) {
  const field = `layers[${index}]`;
  requireObject(layer, field);
  requireKnownFields(layer, field, layerProperties);
  return { label: requiredExactText(layer.label, `${field}.label`, { max: LIMITS.layerLabel }) };
}

function validNode(node, index, layerLabels) {
  const field = `nodes[${index}]`;
  requireObject(node, field);
  requireKnownFields(node, field, nodeProperties);
  const layer = requiredExactText(node.layer, `${field}.layer`, { max: LIMITS.layerLabel });
  if (!layerLabels.includes(layer)) throw new TypeError(`${field}.layer must be one of the layer labels: ${layerLabels.join(", ")}`);
  return {
    label: requiredExactText(node.label, `${field}.label`, { max: LIMITS.label }),
    description: requiredText(node.description, `${field}.description`, { max: LIMITS.description }),
    layer,
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const layers = requireList(value.layers, "layers", { min: LIMITS.layers, max: LIMITS.layers, noun: "layers" }).map(validLayer);
  const layerLabels = layers.map((layer) => layer.label);
  requireDistinctText(layerLabels, "layer labels");
  const nodes = requireList(value.nodes, "nodes", { min: LIMITS.nodes, max: LIMITS.nodes, noun: "nodes" }).map((node, index) => validNode(node, index, layerLabels));
  requireDistinctText(nodes.map((node) => node.label), "node labels");
  layerLabels.forEach((label) => {
    const count = nodes.filter((node) => node.layer === label).length;
    if (count !== CORNERS) throw new TypeError(`Layer ${label} must hold exactly ${CORNERS} nodes, one per corner of its square; it holds ${count}`);
  });
  requireList(value.edges, "edges", { ...LIMITS.edges, noun: "edges" });
  value.edges.forEach((edge, index) => requireKnownFields(edge, `edges[${index}]`, edgeProperties));
  const edges = validEdges(value.edges, new Set(nodes.map((node) => node.label)), { id: LIMITS.label });
  const neighbours = latticeNeighbours(nodes, layerLabels);
  edges.forEach((edge, index) => {
    if (!neighbours(edge.from, edge.to)) {
      throw new TypeError(`edges[${index}] joins ${edge.from} and ${edge.to}, which are not neighbours on the frame: an edge joins consecutive nodes of one layer (the last and first included) or a top node and the bottom node at the same position`);
    }
  });
  requireConnectedGraph(nodes.map((node) => ({ id: node.label })), edges, "nodes and edges");
  return { ...presentationText(value), layers, nodes, edges };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCubeLattice(parameters, measureText, options, localize);
  return { body: React.createElement(CubeLatticeBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
