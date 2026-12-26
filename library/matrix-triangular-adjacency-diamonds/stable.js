import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, STATUS_TONE_IDS, presentationInstruction, presentationText, requireAllOrNone, requireChoice,
  requireDistinctIdentifiers, requireDistinctText, requireKnownFields, requireList, requireObject, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { TriangularAdjacencyBody, layoutTriangularAdjacency } from "./matrix-triangular-adjacency-diamonds.jsx";

export const id = "matrix-triangular-adjacency-diamonds";

const LIMITS = Object.freeze({
  nodes: { min: 4, max: 9 },
  kinds: { min: 2, max: 5 },
  edges: { min: 1, max: 36 },
  label: 28,
  kind: 24,
  level: 16,
  levels: 3,
});

const nodeProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
};

const kindProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.kind },
  tone: {
    type: "string",
    enum: STATUS_TONE_IDS,
    description: "Semantic color of the relation kind, only when the kinds carry a supplied favorable, cautionary, unfavorable or neutral meaning. Give it for every kind or for none.",
  },
};

const edgeProperties = {
  from: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Exact label of one item of the pair." },
  to: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Exact label of the other item of the pair." },
  kind: { type: "string", minLength: 1, maxLength: LIMITS.kind, description: "Exact label of the declared relation kind." },
  strength: {
    type: "integer",
    minimum: 1,
    maximum: LIMITS.levels,
    description: "Supplied ordinal strength: 1 is the weakest of strengthLevels, 3 the strongest. Give it for every relation or for none.",
  },
};

export const systemInstruction =
  `Show pairwise relationships among ${LIMITS.nodes.min} to ${LIMITS.nodes.max} items as a triangular half-matrix of diamond cells: the items are listed down the left, and the cell where two items' diagonals meet holds a dot colored by the kind of relation between them. ` +
  "Suits initiative or project interactions, risk correlations, team or stakeholder collaboration, feature dependencies, ingredient or drug interactions and supplier overlaps. " +
  `Give nodes in the supplied order, each with a distinct label of 1 to ${LIMITS.label} characters. ` +
  `Give relationKinds, ${LIMITS.kinds.min} to ${LIMITS.kinds.max} distinct kinds of relation, each with a label of 1 to ${LIMITS.kind} characters; give each a tone (positive, warning, negative or neutral) only when the request gives the kinds that meaning, for every kind or for none, and never two kinds the same tone. ` +
  `Give edges, ${LIMITS.edges.min} to ${LIMITS.edges.max} related pairs, each with from and to naming two different items by their exact labels and kind naming one declared relation kind exactly. A pair appears at most once, in either order; pairs are undirected. A pair left out means no relation was supplied, not that the items are unrelated. ` +
  `Only when the request rates how strong each relation is, give strength 1 to ${LIMITS.levels} on every edge and strengthLevels, exactly ${LIMITS.levels} labels of 1 to ${LIMITS.level} characters from weakest to strongest (such as Weak, Moderate, Strong); otherwise omit both. ` +
  "Give focus, an item's exact label, only when the request singles out one item whose relations should stand out. " +
  "Use only relations the request supports; never invent pairs, kinds, strengths or numbers. " +
  presentationInstruction("that names the set of items and their relationships");

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    nodes: {
      type: "array",
      minItems: LIMITS.nodes.min,
      maxItems: LIMITS.nodes.max,
      items: { type: "object", additionalProperties: false, properties: nodeProperties, required: ["label"] },
    },
    relationKinds: {
      type: "array",
      minItems: LIMITS.kinds.min,
      maxItems: LIMITS.kinds.max,
      items: { type: "object", additionalProperties: false, properties: kindProperties, required: ["label"] },
    },
    edges: {
      type: "array",
      minItems: LIMITS.edges.min,
      maxItems: LIMITS.edges.max,
      items: { type: "object", additionalProperties: false, properties: edgeProperties, required: ["from", "to", "kind"] },
    },
    strengthLevels: {
      type: "array",
      minItems: LIMITS.levels,
      maxItems: LIMITS.levels,
      items: { type: "string", minLength: 1, maxLength: LIMITS.level },
      description: "Names of the three ordinal strengths, weakest first. Only with a strength on every edge.",
    },
    focus: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Exact label of the one item whose row and column are highlighted." },
  },
  required: ["nodes", "relationKinds", "edges"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Focus accent", optional: true },
};

function validNode(node, index) {
  const field = `nodes[${index}]`;
  requireKnownFields(node, field, nodeProperties);
  return { label: requiredExactText(node.label, `${field}.label`, { max: LIMITS.label }) };
}

function validKind(kind, index) {
  const field = `relationKinds[${index}]`;
  requireKnownFields(kind, field, kindProperties);
  return {
    label: requiredExactText(kind.label, `${field}.label`, { max: LIMITS.kind }),
    ...(kind.tone !== undefined && { tone: requireChoice(kind.tone, `${field}.tone`, STATUS_TONE_IDS) }),
  };
}

function validEdge(edge, index, labels, kinds) {
  const field = `edges[${index}]`;
  requireKnownFields(edge, field, edgeProperties);
  const from = requiredExactText(edge.from, `${field}.from`, { max: LIMITS.label });
  const to = requiredExactText(edge.to, `${field}.to`, { max: LIMITS.label });
  const kind = requiredExactText(edge.kind, `${field}.kind`, { max: LIMITS.kind });
  if (!labels.includes(from)) throw new TypeError(`${field}.from "${from}" must exactly match a node label`);
  if (!labels.includes(to)) throw new TypeError(`${field}.to "${to}" must exactly match a node label`);
  if (from === to) throw new TypeError(`${field} must relate two different nodes, not "${from}" to itself`);
  if (!kinds.includes(kind)) throw new TypeError(`${field}.kind "${kind}" must exactly match a declared relationKinds label`);
  return {
    from, to, kind,
    ...(edge.strength !== undefined && { strength: requiredNumber(edge.strength, `${field}.strength`, { min: 1, max: LIMITS.levels, integer: true }) }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const nodes = requireList(value.nodes, "nodes", { ...LIMITS.nodes, noun: "nodes" }).map(validNode);
  const labels = nodes.map((node) => node.label);
  requireDistinctText(labels, "Node labels");

  const relationKinds = requireList(value.relationKinds, "relationKinds", { ...LIMITS.kinds, noun: "relation kinds" }).map(validKind);
  const kindLabels = relationKinds.map((kind) => kind.label);
  requireDistinctText(kindLabels, "Relation kind labels");
  requireAllOrNone(relationKinds, "tone", "relationKinds[].tone must be given for every kind or for none");
  if (relationKinds[0].tone !== undefined) requireDistinctIdentifiers(relationKinds.map((kind) => kind.tone), "Relation kind tones");

  const edges = requireList(value.edges, "edges", { ...LIMITS.edges, noun: "edges" }).map((edge, index) => validEdge(edge, index, labels, kindLabels));
  const pairs = new Set();
  edges.forEach((edge, index) => {
    const pair = JSON.stringify([edge.from, edge.to].sort());
    if (pairs.has(pair)) throw new TypeError(`edges[${index}] repeats the pair "${edge.from}" and "${edge.to}"; each pair appears once, in either order`);
    pairs.add(pair);
  });
  requireAllOrNone(edges, "strength", "edges[].strength must be given for every edge or for none");
  const rated = edges[0].strength !== undefined;

  let strengthLevels;
  if (value.strengthLevels !== undefined) {
    strengthLevels = requireList(value.strengthLevels, "strengthLevels", { min: LIMITS.levels, max: LIMITS.levels, noun: "levels" })
      .map((level, index) => requiredText(level, `strengthLevels[${index}]`, { max: LIMITS.level }));
    requireDistinctText(strengthLevels, "strengthLevels");
  }
  if (rated && !strengthLevels) throw new TypeError("strengthLevels must name the three strengths when edges carry a strength");
  if (strengthLevels && !rated) throw new TypeError("strengthLevels needs a strength on every edge");

  let focus;
  if (value.focus !== undefined) {
    focus = requiredExactText(value.focus, "focus", { max: LIMITS.label });
    if (!labels.includes(focus)) throw new TypeError(`focus "${focus}" must exactly match a node label`);
  }

  return {
    ...presentationText(value),
    nodes,
    relationKinds,
    edges,
    ...(strengthLevels && { strengthLevels }),
    ...(focus !== undefined && { focus }),
  };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutTriangularAdjacency(parameters, measureText, options);
  return {
    body: React.createElement(TriangularAdjacencyBody, { layout, parameters, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
