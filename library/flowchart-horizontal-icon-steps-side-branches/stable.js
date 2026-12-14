import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, FLOW_NODE_KINDS, STABLE_RESPONSE_PROPERTIES, branchingFlow, presentationInstruction, presentationText, requireChoice, requireList, requireObject,
  requiredIcon, requiredText, validFlowEdge,
} from "svgdiagram-ai/kit";
import { FLOW_LIMITS, FlowchartBody, layoutFlowchart } from "./flowchart-horizontal-icon-steps-side-branches.jsx";

export const id = "flowchart-horizontal-icon-steps-side-branches";

const LIMITS = Object.freeze({ nodes: [4, 10], edges: [3, 11], id: 24, label: 32, edgeLabel: 12 });

export const systemInstruction = `Show a left-to-right flowchart: a short process that runs from a start through icon steps to an end, with one or two yes/no decisions whose other answer takes a side lane and rejoins it or ends early, such as a deployment pipeline, a lead qualification, a document approval, or a password reset. Use only for a forward-moving flow with one or two decisions. Loops, retry paths, flows without decisions, three or more decisions, actor swimlanes, timelines, hierarchies and comparisons are outside this design.
Give nodes and edges. Each node has a short unique id (such as run-tests), a label of a few words, and a kind: start (exactly one), process (a step), decision (a yes/no question ending in ?), or end (an outcome such as Deployed). Give ${LIMITS.nodes[0]} to ${LIMITS.nodes[1]} nodes with ${FLOW_LIMITS.decisions[0]} or ${FLOW_LIMITS.decisions[1]} decisions. Every node except decisions has one icon id. Each edge goes from one node id to another. Start and every process have exactly one outgoing edge, every decision exactly two, and end nodes none.
Build one main path from the start to an end node. For each decision, list first the edge that continues the main path and then the edge that branches off, and label both decision edges with distinct short answers such as Yes and No or Pass and Fail; edges that do not leave a decision have no label. A branch holds at most ${FLOW_LIMITS.maxBranchSteps} steps, then either rejoins a later step of the main path or finishes at its own end node; it holds no decisions, and no two branches share a step or an end node. Never link back to an earlier node. Make every label specific: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the flow")}
Icons: use a Tabler icon that fits the step (such as tabler:player-play, tabler:code, tabler:test-pipe, tabler:mail, tabler:flag, tabler:circle-check). When a step is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:github-light, thesvg-color:slack, thesvg-color:docker).`;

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
          icon: { type: "string", maxLength: 64 },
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
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validNode(node, index) {
  const field = `nodes[${index}]`;
  requireObject(node, field);
  requireChoice(node.kind, `${field}.kind`, FLOW_NODE_KINDS);
  const base = { id: requiredText(node.id, `${field}.id`, { max: LIMITS.id }), label: requiredText(node.label, `${field}.label`, { max: LIMITS.label }), kind: node.kind };
  if (node.kind === "decision") {
    if (node.icon !== undefined) throw new TypeError(`${field}.icon must be omitted for a decision`);
    return base;
  }
  return { ...base, icon: requiredIcon(node.icon, `${field}.icon`) };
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
