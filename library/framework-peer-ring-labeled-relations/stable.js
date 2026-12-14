import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireKnownFields,
  requireList,
  requiredText,
  requiredExactText,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import {
  layoutDiagram,
  DiagramBody,
} from "./framework-peer-ring-labeled-relations.jsx";
export const id = "framework-peer-ring-labeled-relations";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const identity = text(24);
export const systemInstruction =
  "Show four to six named peers at equal positions around a ring with three to six exact directed peer-to-peer relationships. Every node has internal id up to 24 characters and name up to 20 characters. Each edge has from and to exact node references and label up to 40 characters. Reject self-links and more than one edge for an unordered pair; every peer must take part, with total degree at most three. Circular positions preserve supplied order and express peers, not hierarchy, rank or a central hub. Numbered link keys match a complete relationship ledger. Supply footnote up to 90 characters explaining that pair names read sender / receiver and crossing lines are not additional nodes. Suitable for partnership maps, stakeholder relations and cross-functional dependencies. " +
  presentationInstruction("that names the peer relationships");
const nodeProperties = { id: identity, name: text(20) },
  edgeProperties = { from: identity, to: identity, label: text(40) };
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    footnote: text(90),
    nodes: {
      type: "array",
      minItems: 4,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        properties: nodeProperties,
        required: ["id", "name"],
      },
    },
    edges: {
      type: "array",
      minItems: 3,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        properties: edgeProperties,
        required: ["from", "to", "label"],
      },
    },
  },
  required: ["footnote", "nodes", "edges"],
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const nodes = requireList(value.nodes, "nodes", {
    min: 4,
    max: 6,
    noun: "peers",
  }).map((n, i) => {
    requireKnownFields(n, `nodes[${i}]`, nodeProperties);
    return {
      id: requiredExactText(n.id, `nodes[${i}].id`, { max: 24 }),
      name: requiredText(n.name, `nodes[${i}].name`, { max: 20 }),
    };
  });
  if (new Set(nodes.map((n) => n.id)).size !== nodes.length)
    throw new TypeError("Peer identities must be distinct");
  requireDistinctText(
    nodes.map((n) => n.name),
    "Peer names",
  );
  const edges = requireList(value.edges, "edges", {
    min: 3,
    max: 6,
    noun: "peer relationships",
  }).map((e, i) => {
    requireKnownFields(e, `edges[${i}]`, edgeProperties);
    const from = requiredExactText(e.from, `edges[${i}].from`, { max: 24 }),
      to = requiredExactText(e.to, `edges[${i}].to`, { max: 24 });
    if (
      from === to ||
      !nodes.some((n) => n.id === from) ||
      !nodes.some((n) => n.id === to)
    )
      throw new TypeError(
        "Relationships must reference two distinct exact peers",
      );
    return {
      from,
      to,
      label: requiredText(e.label, `edges[${i}].label`, { max: 40 }),
    };
  });
  if (
    new Set(edges.map((e) => JSON.stringify([e.from, e.to].sort()))).size !==
    edges.length
  )
    throw new TypeError(
      "Every unordered peer pair supports one directed relationship",
    );
  for (const n of nodes) {
    const degree = edges.filter((e) => e.from === n.id || e.to === n.id).length;
    if (degree < 1 || degree > 3)
      throw new TypeError(
        "Every peer participates in one to three relationships",
      );
  }
  return {
    ...presentationText(value),
    footnote: requiredText(value.footnote, "footnote", { max: 90 }),
    nodes,
    edges,
  };
}
export function render(parameters, { measureText }) {
  const layout = layoutDiagram(parameters, measureText);
  return {
    body: React.createElement(DiagramBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}
export default { id, systemInstruction, responseSchema, validate, render };
