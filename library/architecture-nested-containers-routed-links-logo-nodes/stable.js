import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, edgeSchema, nodeIds, nodeSchema, optionalText,
  presentationInstruction, presentationText, requireList, requireObject, requiredText, validEdges, validNode,
} from "svgdiagram-ai/kit";
import { MAX_LEVELS, NestedBody, groupLevels, layoutNested } from "./architecture-nested-containers-routed-links-logo-nodes.jsx";

export const id = "architecture-nested-containers-routed-links-logo-nodes";

const LIMITS = Object.freeze({ groups: [2, 8], nodes: [2, 14], edges: [1, 14], id: 24, name: 24, label: 24, description: 28, edgeLabel: 16 });

export const systemInstruction = `Show a nested cloud or cluster architecture: components placed inside containers that sit inside larger containers, with arrows for the calls between components, such as an AWS account holding a VPC that holds public and private subnets, a GCP project holding a VPC, or a Kubernetes cluster holding namespaces.
Give ${LIMITS.groups[0]}–${LIMITS.groups[1]} groups, each with a short unique id (such as vpc), a name (such as Production VPC), an optional description of a few words (such as 10.0.0.0/16 or eu-west-1), and, when it sits inside another group, parent: the id of that group. Nest at most ${MAX_LEVELS} levels deep (such as account, then VPC, then subnet); a group without a parent is a top-level box, and several top-level boxes sit side by side (such as an AWS account beside a third-party service). Every group holds at least one node, directly or through the groups inside it.
Give ${LIMITS.nodes[0]}–${LIMITS.nodes[1]} nodes in any order; each has a short unique id (such as alb), a label naming the component (such as Load balancer or RDS Postgres), an optional description of a few words, one icon id, and group: the id of the one group that holds it, the innermost box it sits in.
Give ${LIMITS.edges[0]}–${LIMITS.edges[1]} edges for the calls or data flows between nodes, each from one node id to another, in the direction the data or request travels; an edge may cross any number of boxes. Keep one edge per node pair, add a label of 1–${LIMITS.edgeLabel} characters (such as HTTPS or gRPC) only where the protocol or payload matters, and link each node to just a few others so the arrows can be drawn without tangling. Keep group ids, group names, node ids and node labels to 1–${LIMITS.name} characters and each supplied description to 1–${LIMITS.description} characters. Optional content is omitted when absent; never supply empty text or null. Never invent addresses, regions, accounts, counts, amounts or dates. Make every label and description specific: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the system")}
${NODE_ICON_INSTRUCTION}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    groups: {
      type: "array",
      minItems: LIMITS.groups[0],
      maxItems: LIMITS.groups[1],
      items: {
        type: "object",
        properties: {
          id: { type: "string", minLength: 1, maxLength: LIMITS.id },
          name: { type: "string", minLength: 1, maxLength: LIMITS.name },
          description: { type: "string", minLength: 1, maxLength: LIMITS.description },
          parent: { type: "string", minLength: 1, maxLength: LIMITS.id },
        },
        required: ["id", "name"],
      },
    },
    nodes: { type: "array", minItems: LIMITS.nodes[0], maxItems: LIMITS.nodes[1], items: nodeSchema(LIMITS, { group: { type: "string", minLength: 1, maxLength: LIMITS.id } }) },
    edges: { type: "array", minItems: LIMITS.edges[0], maxItems: LIMITS.edges[1], items: edgeSchema(LIMITS, { labelled: true }) },
  },
  required: ["groups", "nodes", "edges"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validGroup(group, index) {
  const field = `groups[${index}]`;
  requireObject(group, field);
  const description = optionalText(group.description, `${field}.description`, { max: LIMITS.description });
  const parent = optionalText(group.parent, `${field}.parent`, { max: LIMITS.id });
  return {
    id: requiredText(group.id, `${field}.id`, { max: LIMITS.id }),
    name: requiredText(group.name, `${field}.name`, { max: LIMITS.name }),
    ...(description !== undefined && { description }),
    ...(parent !== undefined && { parent }),
  };
}

function validGroupedNode(node, index, groupIds) {
  const field = `nodes[${index}]`;
  const valid = validNode(node, field, LIMITS);
  const group = requiredText(node.group, `${field}.group`, { max: LIMITS.id });
  if (!groupIds.includes(group)) throw new TypeError(`${field}.group must be one of the group ids: ${groupIds.join(", ")}`);
  return { ...valid, group };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.groups, "groups", { min: LIMITS.groups[0], max: LIMITS.groups[1], noun: "groups" });
  requireList(value.nodes, "nodes", { min: LIMITS.nodes[0], max: LIMITS.nodes[1], noun: "nodes" });
  requireList(value.edges, "edges", { min: LIMITS.edges[0], max: LIMITS.edges[1], noun: "edges" });
  const groups = value.groups.map(validGroup);
  const groupIds = groups.map(group => group.id);
  if (new Set(groupIds).size !== groups.length) throw new TypeError("Every group id must be unique");
  groupLevels(groups);
  const nodes = value.nodes.map((node, index) => validGroupedNode(node, index, groupIds));
  const edges = validEdges(value.edges, nodeIds(nodes), LIMITS, { labelled: true });
  rejectBoxLoops(groups, nodes, edges);
  const held = new Set(nodes.flatMap(node => ancestry(groups, node.group)));
  const empty = groups.find(group => !held.has(group.id));
  if (empty) throw new TypeError(`Group ${empty.id} holds no node; give it a node, or remove it and every group inside it`);
  return { ...presentationText(value), groups, nodes, edges };
}

// The chain of boxes around a node, outermost first, ending with the node itself.
function boxChain(groups, node) {
  const chain = [`node ${node.id}`];
  for (let at = groups.find(group => group.id === node.group); at; at = groups.find(group => group.id === at.parent)) chain.unshift(`group ${at.id}`);
  return chain;
}

// An edge joins, at the level where its two ends part ways, the two boxes (or nodes) that hold them. Boxes that call each
// other in a loop make the engine draw the return calls around the outside, so a loop of boxes is rejected.
function rejectBoxLoops(groups, nodes, edges) {
  const chains = new Map(nodes.map(node => [node.id, boxChain(groups, node)]));
  const calls = new Map();
  for (const { from, to } of edges) {
    const [first, second] = [chains.get(from), chains.get(to)];
    const apart = first.findIndex((box, at) => box !== second[at]);
    const level = first.slice(0, apart).join(" > ");
    const [source, target] = [first[apart], second[apart]];
    if (!calls.has(level)) calls.set(level, new Map());
    calls.get(level).set(source, [...(calls.get(level).get(source) ?? []), target]);
  }
  for (const graph of calls.values()) {
    const visiting = new Set(), done = new Set();
    const visit = (box) => {
      if (done.has(box)) return;
      if (visiting.has(box)) throw new TypeError(`Calls loop back to ${box.replace(/^\w+ /, "")}: calls between boxes, or between nodes in one box, must all travel one way; drop the return call or move a node to the box where the call starts`);
      visiting.add(box);
      for (const next of graph.get(box) ?? []) visit(next);
      visiting.delete(box);
      done.add(box);
    };
    for (const box of graph.keys()) visit(box);
  }
}

function ancestry(groups, id) {
  const group = groups.find(candidate => candidate.id === id);
  return group.parent === undefined ? [id] : [id, ...ancestry(groups, group.parent)];
}

export async function render({ title, subtext, groups, nodes, edges }, { measureText, options }) {
  const layout = await layoutNested({ groups, nodes, edges }, measureText, options);
  return {
    body: React.createElement(NestedBody, { groups, nodes, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
