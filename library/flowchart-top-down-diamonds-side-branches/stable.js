import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, FLOW_NODE_KINDS, STABLE_RESPONSE_PROPERTIES, branchingFlow, presentationInstruction, presentationText, requireChoice, requireList, requireObject,
  requiredText, validFlowEdge,
} from "svgdiagram-ai/kit";
import { FLOW_LIMITS, FlowchartBody, layoutFlowchart } from "./flowchart-top-down-diamonds-side-branches.jsx";

export const id = "flowchart-top-down-diamonds-side-branches";

const LIMITS = Object.freeze({ nodes: [4, 12], edges: [3, 14], id: 24, label: 40, edgeLabel: 14 });

export const systemInstruction = `Show a top-down flowchart: a process that starts, runs through steps, and reaches yes/no decisions whose branches either rejoin the main path or end early, such as an order approval, a support triage, a signup check, or a refund policy.
Give nodes and edges. Each node has a unique id of 1–24 characters (such as check-stock), a label of 1–40 characters, and a kind: start (exactly one, the first node), process (a step), decision (a yes/no question ending in ?), or end (an outcome such as Order shipped). Give ${LIMITS.nodes[0]} to ${LIMITS.nodes[1]} nodes with ${FLOW_LIMITS.decisions[0]} to ${FLOW_LIMITS.decisions[1]} decisions. Give 3–14 edges, each from one node id to another. Start and every process have exactly one outgoing edge, every decision exactly two, and end nodes none.
Build one main path from the start down to an end node. For each decision, list first the edge that continues the main path and then the edge that branches off, and label both decision edges with a distinct answer of 1–14 characters such as Yes and No or Approved and Rejected; edges that do not leave a decision have no label. A branch holds at most ${FLOW_LIMITS.maxBranchSteps} steps, then either rejoins a later step of the main path or finishes at its own end node; it holds no decisions, and no two branches share a step or an end node. Never link back to an earlier node. Never invent numerical thresholds, prices, dates, or durations. Make every label specific: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the flow")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    nodes: {
      type: "array",
      minItems: LIMITS.nodes[0],
      maxItems: LIMITS.nodes[1],
      items: {
        type: "object",
        properties: {
          id: { type: "string", maxLength: LIMITS.id },
          label: { type: "string", maxLength: LIMITS.label },
          kind: { type: "string", enum: FLOW_NODE_KINDS },
        },
        required: ["id", "label", "kind"],
      },
    },
    edges: {
      type: "array",
      minItems: LIMITS.edges[0],
      maxItems: LIMITS.edges[1],
      items: {
        type: "object",
        properties: {
          from: { type: "string", maxLength: LIMITS.id },
          to: { type: "string", maxLength: LIMITS.id },
          label: { type: "string", maxLength: LIMITS.edgeLabel },
        },
        required: ["from", "to"],
      },
    },
  },
  required: ["nodes", "edges"],
};

export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !["iconShape", "iconSize", "iconPaint", "iconShell"].includes(name))),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validNode(node, index) {
  const field = `nodes[${index}]`;
  requireObject(node, field);
  requireChoice(node.kind, `${field}.kind`, FLOW_NODE_KINDS);
  return { id: requiredText(node.id, `${field}.id`, { max: LIMITS.id }), label: requiredText(node.label, `${field}.label`, { max: LIMITS.label }), kind: node.kind };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.nodes, "nodes", { min: LIMITS.nodes[0], max: LIMITS.nodes[1], noun: "nodes" });
  requireList(value.edges, "edges", { min: LIMITS.edges[0], max: LIMITS.edges[1], noun: "edges" });
  const nodes = value.nodes.map(validNode);
  const kinds = new Map(nodes.map((node) => [node.id, node.kind]));
  if (kinds.size !== nodes.length) throw new TypeError("Every node id must be unique");
  const edges = value.edges.map((edge, index) => validFlowEdge(edge, index, kinds, { idLength: LIMITS.id, labelLength: LIMITS.edgeLabel }));
  branchingFlow(nodes, edges, FLOW_LIMITS);
  return { ...presentationText(value), nodes, edges };
}

export function render({ title, subtext, nodes, edges }, { measureText, options }) {
  const layout = layoutFlowchart({ nodes, edges }, measureText, options);
  return {
    body: React.createElement(FlowchartBody, { nodes, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
