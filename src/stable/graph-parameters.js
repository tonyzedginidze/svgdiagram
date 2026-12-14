import { optionalText, requireObject, requiredExactText, requiredIcon, requiredText } from "./parameter-validation.js";

// The nodes and edges of a diagram of components, as every such design's schema and validator state them: a node has an
// id that edges refer to, a label, an optional description, and an icon; an edge joins two nodes by id and may carry a
// label. A design adds its own node fields (such as its group) beside these.

// The schema of one node, with the longest id, label, and description it allows; extraProperties are the design's own, all required.
export function nodeSchema({ id, label, description }, extraProperties = {}) {
  return {
    type: "object",
    properties: {
      id: { type: "string", minLength: 1, maxLength: id },
      label: { type: "string", minLength: 1, maxLength: label },
      description: { type: "string", minLength: 1, maxLength: description },
      icon: { type: "string", minLength: 1, maxLength: 64 },
      ...extraProperties,
    },
    required: ["id", "label", "icon", ...Object.keys(extraProperties)],
  };
}

// The schema of one edge, with the longest node id it names; labelled adds its optional label, up to edgeLabel characters.
export function edgeSchema({ id, edgeLabel }, { labelled = false } = {}) {
  return {
    type: "object",
    properties: {
      from: { type: "string", minLength: 1, maxLength: id },
      to: { type: "string", minLength: 1, maxLength: id },
      ...(labelled && { label: { type: "string", minLength: 1, maxLength: edgeLabel } }),
    },
    required: ["from", "to"],
  };
}

export function validNode(node, field, { id, label, description }) {
  requireObject(node, field);
  const optional = optionalText(node.description, `${field}.description`, { max: description });
  return {
    id: requiredExactText(node.id, `${field}.id`, { max: id }),
    label: requiredText(node.label, `${field}.label`, { max: label }),
    ...(optional !== undefined && { description: optional }),
    icon: requiredIcon(node.icon, `${field}.icon`),
  };
}

// The nodes' ids, which must be unique.
export function nodeIds(nodes) {
  const ids = new Set(nodes.map((node) => node.id));
  if (ids.size !== nodes.length) throw new TypeError("Every node id must be unique");
  return ids;
}

export function requireConnectedGraph(nodes, edges, field = "graph") {
  const ids = nodeIds(nodes);
  if (!ids.size) throw new TypeError(`${field} needs at least one node`);
  const neighbors = new Map([...ids].map((id) => [id, []]));
  for (const { from, to } of edges) {
    if (!ids.has(from) || !ids.has(to)) throw new TypeError(`${field} edges must reference supplied node ids exactly`);
    neighbors.get(from).push(to);
    neighbors.get(to).push(from);
  }
  const connected = new Set(), pending = [nodes[0].id];
  while (pending.length) {
    const id = pending.pop();
    if (connected.has(id)) continue;
    connected.add(id);
    pending.push(...neighbors.get(id).filter((neighbor) => !connected.has(neighbor)));
  }
  if (connected.size !== ids.size) throw new TypeError(`${field}: every node must belong to one connected structure`);
  return nodes;
}

// The edges, each from one node to another that exists. Two edges may join the same pair of nodes only in opposite
// directions, and only when both: true. `name` is what the design calls the list, for its error messages.
export function validEdges(edges, ids, limits, { labelled = false, both = false, name = "edges" } = {}) {
  const valid = edges.map((edge, index) => {
    const field = `${name}[${index}]`;
    requireObject(edge, field);
    const from = requiredExactText(edge.from, `${field}.from`, { max: limits.id });
    const to = requiredExactText(edge.to, `${field}.to`, { max: limits.id });
    for (const end of [from, to]) if (!ids.has(end)) throw new TypeError(`${field} names ${end}, which is not a node id`);
    if (from === to) throw new TypeError(`${field} must join two different nodes`);
    const label = labelled ? optionalText(edge.label, `${field}.label`, { max: limits.edgeLabel }) : undefined;
    return { from, to, ...(label !== undefined && { label }) };
  });
  const pair = (edge) => JSON.stringify(both ? [edge.from, edge.to] : [edge.from, edge.to].sort());
  if (new Set(valid.map(pair)).size !== valid.length) {
    throw new TypeError(both ? "Two edges join the same nodes in the same direction; keep one" : "Two edges join the same pair of nodes; keep one");
  }
  return valid;
}
