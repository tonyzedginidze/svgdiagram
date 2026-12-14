import { nodeIds, requireConnectedGraph, validEdges } from "./graph-parameters.js";
import { optionalText, requireKnownFields, requireList, requiredExactText, requiredText } from "./parameter-validation.js";

// A concept map is a set of concepts joined by directed links that each carry a linking phrase, so every link reads as a
// proposition: "Leaves" - "capture" - "Sunlight". It has no single centre: concepts run from the most general to the most
// specific, and a link that does not step down exactly one level is a cross-link.
export const CONCEPT_MAP_TEXT = Object.freeze({ id: 24, label: 22, edgeLabel: 18, group: 22 });

const nodeProperties = (grouped) => ({
  id: { type: "string", minLength: 1, maxLength: CONCEPT_MAP_TEXT.id },
  label: { type: "string", minLength: 1, maxLength: CONCEPT_MAP_TEXT.label, description: "The exact supplied concept name, including its original spelling and accents." },
  ...(grouped && { group: { type: "string", minLength: 1, maxLength: CONCEPT_MAP_TEXT.group } }),
});

const edgeProperties = {
  from: { type: "string", minLength: 1, maxLength: CONCEPT_MAP_TEXT.id },
  to: { type: "string", minLength: 1, maxLength: CONCEPT_MAP_TEXT.id },
  label: { type: "string", minLength: 1, maxLength: CONCEPT_MAP_TEXT.edgeLabel, description: "The linking phrase. Preserve the supplied wording and qualifiers so the proposition keeps its meaning." },
};

// The schema properties of a concept map with its count ranges; grouped adds the theme every concept names.
export function conceptMapSchema({ nodes: [minNodes, maxNodes], edges: [minEdges, maxEdges] }, { grouped = false } = {}) {
  const properties = nodeProperties(grouped);
  return {
    nodes: { type: "array", minItems: minNodes, maxItems: maxNodes, items: { type: "object", additionalProperties: false, properties, required: Object.keys(properties) } },
    edges: { type: "array", minItems: minEdges, maxItems: maxEdges, items: { type: "object", additionalProperties: false, properties: edgeProperties, required: ["from", "to", "label"] } },
  };
}

// The sentences every concept map's instruction shares: what the fields hold and what must never be changed.
export function conceptMapInstruction({ nodes: [minNodes, maxNodes], edges: [minEdges, maxEdges], linksPerNode, levels, groups }) {
  return `Give ${minNodes} to ${maxNodes} nodes, the concepts, each with a short unique id (such as leaves) and a label of 1–${CONCEPT_MAP_TEXT.label} characters naming the concept as a noun or noun phrase (such as Leaves or Carbon dioxide)${groups ? `, and a group of 1–${CONCEPT_MAP_TEXT.group} characters naming the theme it belongs to, using ${groups[0]} to ${groups[1]} distinct groups with exactly matching spelling` : ""}. `
    + `Give ${minEdges}–${maxEdges} edges, each from one node id to another with a label of 1–${CONCEPT_MAP_TEXT.edgeLabel} characters: the linking phrase, a verb or short verb phrase (such as absorb, is made of, leads to) so that the from label, the phrase and the to label read as one true statement. Point each edge from the more general concept to the more specific one where the subject has such an order. `
    + `Every node has at least one edge and at most ${linksPerNode}, counting those leaving and entering it, every concept belongs to one connected map, and no chain of edges runs through more than ${levels} nodes in a row. Never give two edges between the same pair of nodes or an edge from a node to itself. `
    + "Preserve every supplied concept and relationship, including the wording and qualifiers of supplied linking phrases. Never merge concepts, redirect or drop links, or invent a relationship the request and common knowledge do not support. Never put numbers, amounts or dates in a linking phrase unless the request supplies them.";
}

// Each concept's level: 0 for a concept nothing leads to, otherwise one more than the deepest concept leading to it. A
// link that closes a cycle (found depth first, in edge order) is set aside, so a loop never deepens the map.
export function conceptLevels(nodes, edges) {
  const outgoing = new Map(nodes.map((node) => [node.id, []]));
  edges.forEach((edge, index) => outgoing.get(edge.from).push({ to: edge.to, index }));
  const closing = new Set(), seen = new Set(), active = new Set();
  const visit = (id) => {
    seen.add(id);
    active.add(id);
    for (const { to, index } of outgoing.get(id)) {
      if (active.has(to)) closing.add(index);
      else if (!seen.has(to)) visit(to);
    }
    active.delete(id);
  };
  const entered = new Set(edges.map((edge) => edge.to));
  for (const node of nodes) if (!entered.has(node.id) && !seen.has(node.id)) visit(node.id);
  for (const node of nodes) if (!seen.has(node.id)) visit(node.id);
  const forward = edges.filter((_, index) => !closing.has(index));
  const level = new Map();
  const levelOf = (id) => {
    if (!level.has(id)) level.set(id, Math.max(-1, ...forward.filter((edge) => edge.to === id).map((edge) => levelOf(edge.from))) + 1);
    return level.get(id);
  };
  nodes.forEach((node) => levelOf(node.id));
  return level;
}

// The validated concepts and propositions, in the input's shape.
export function validConceptMap(value, { nodes: [minNodes, maxNodes], edges: [minEdges, maxEdges], linksPerNode, levels, groups }) {
  const properties = nodeProperties(Boolean(groups));
  requireList(value.nodes, "nodes", { min: minNodes, max: maxNodes, noun: "concepts" });
  requireList(value.edges, "edges", { min: minEdges, max: maxEdges, noun: "propositions" });
  const nodes = value.nodes.map((node, index) => {
    const field = `nodes[${index}]`;
    requireKnownFields(node, field, properties);
    return {
      id: requiredExactText(node.id, `${field}.id`, { max: CONCEPT_MAP_TEXT.id }),
      label: requiredText(node.label, `${field}.label`, { max: CONCEPT_MAP_TEXT.label }),
      ...(groups && { group: requiredText(node.group, `${field}.group`, { max: CONCEPT_MAP_TEXT.group }) }),
    };
  });
  value.edges.forEach((edge, index) => requireKnownFields(edge, `edges[${index}]`, edgeProperties));
  const edges = validEdges(value.edges, nodeIds(nodes), CONCEPT_MAP_TEXT, { labelled: true });
  edges.forEach((edge, index) => {
    if (optionalText(edge.label, `edges[${index}].label`, { max: CONCEPT_MAP_TEXT.edgeLabel }) === undefined) throw new TypeError(`edges[${index}].label is required: every link of a concept map carries its linking phrase`);
  });
  requireConnectedGraph(nodes, edges, "The concept map");
  for (const node of nodes) {
    const links = edges.filter((edge) => edge.from === node.id || edge.to === node.id).length;
    if (links > linksPerNode) throw new TypeError(`Concept ${node.id} has ${links} links; at most ${linksPerNode} can be drawn clearly in this composition; preserve the supplied relationships`);
  }
  const depth = Math.max(...conceptLevels(nodes, edges).values()) + 1;
  if (depth > levels) throw new TypeError(`The links chain ${depth} concepts in a row; at most ${levels} levels can be drawn compactly in this composition; preserve the supplied relationships`);
  if (groups) {
    const count = new Set(nodes.map((node) => node.group)).size;
    if (count < groups[0] || count > groups[1]) throw new TypeError(`The concepts name ${count} groups; this composition draws ${groups[0]} to ${groups[1]}`);
  }
  return { nodes, edges };
}
