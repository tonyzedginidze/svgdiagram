import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES, DESIGN_STYLE_OPTIONS, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredExactText,
  requiredText,
} from "svgdiagram-ai/kit";
import { PinboardBody, layoutPinboard } from "./framework-pinboard-strings-connected-signals.jsx";

export const id = "framework-pinboard-strings-connected-signals";

const LIMITS = Object.freeze({ nodes: { min: 5, max: 12 }, edges: { min: 1, max: 12 }, members: { min: 3, max: 6 }, outside: 2, label: 32, description: 40, conclusion: 64 });

export const systemInstruction = `Show ${LIMITS.nodes.min} to ${LIMITS.nodes.max} numbered signals as pushpins on a framed board, with strings stretched between connected pins and a closed loop of string around the pins that together support one conclusion, which labels the shaded area the loop encloses. Signals in no connection and outside the loop stay muted. Use for research synthesis, root-cause investigations, market insight, competitive intelligence or incident reviews: scattered observations joined into one finding.
Give the nodes, each with a label of 1 to ${LIMITS.label} characters naming the signal and a description of 1 to ${LIMITS.description} characters naming where it comes from (a survey, an interview, a dashboard, a report). Labels must be distinct.
Give ${LIMITS.edges.min} to ${LIMITS.edges.max} edges, each joining two different nodes by their exact labels in from and to, only where the request supports a link; never invent links, and never join two members of the conclusion, which the loop already joins.
Give the conclusion: a label of 1 to ${LIMITS.conclusion} characters stating the finding, and ${LIMITS.members.min} to ${LIMITS.members.max} members, the exact labels of the nodes that support it, in the order the loop runs round them; leave at least ${LIMITS.outside} nodes outside it. Pin positions are schematic: never rely on them for meaning, and never invent numbers.
${presentationInstruction("that names the investigation")}`;

const nodeProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};
const edgeProperties = { from: { type: "string", minLength: 1, maxLength: LIMITS.label }, to: { type: "string", minLength: 1, maxLength: LIMITS.label } };
const conclusionProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.conclusion },
  members: { type: "array", minItems: LIMITS.members.min, maxItems: LIMITS.members.max, items: { type: "string", minLength: 1, maxLength: LIMITS.label } },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    nodes: { type: "array", minItems: LIMITS.nodes.min, maxItems: LIMITS.nodes.max, items: { type: "object", additionalProperties: false, properties: nodeProperties, required: ["label", "description"] } },
    edges: { type: "array", minItems: LIMITS.edges.min, maxItems: LIMITS.edges.max, items: { type: "object", additionalProperties: false, properties: edgeProperties, required: ["from", "to"] } },
    conclusion: { type: "object", additionalProperties: false, properties: conclusionProperties, required: ["label", "members"] },
  },
  required: ["nodes", "edges", "conclusion"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validNode(node, index) {
  const path = `nodes[${index}]`;
  requireKnownFields(node, path, nodeProperties);
  return { label: requiredExactText(node.label, `${path}.label`, { max: LIMITS.label }), description: requiredText(node.description, `${path}.description`, { max: LIMITS.description }) };
}

function nodeReference(value, path, labels) {
  const label = requiredExactText(value, path, { max: LIMITS.label });
  if (!labels.has(label)) throw new TypeError(`${path} must be the exact label of a node; received ${label}`);
  return label;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const nodes = requireList(value.nodes, "nodes", { ...LIMITS.nodes, noun: "nodes" }).map(validNode);
  requireDistinctText(nodes.map((node) => node.label), "node labels");
  const labels = new Set(nodes.map((node) => node.label));

  requireKnownFields(value.conclusion, "conclusion", conclusionProperties);
  const members = requireList(value.conclusion.members, "conclusion.members", { ...LIMITS.members, noun: "members" })
    .map((member, index) => nodeReference(member, `conclusion.members[${index}]`, labels));
  if (new Set(members).size !== members.length) throw new TypeError("conclusion.members must name each node once");
  if (nodes.length - members.length < LIMITS.outside) throw new TypeError(`Leave at least ${LIMITS.outside} nodes outside the conclusion`);
  const conclusion = { label: requiredText(value.conclusion.label, "conclusion.label", { max: LIMITS.conclusion }), members };

  const memberSet = new Set(members), pairs = new Set();
  const edges = requireList(value.edges, "edges", { ...LIMITS.edges, noun: "edges" }).map((edge, index) => {
    const path = `edges[${index}]`;
    requireKnownFields(edge, path, edgeProperties);
    const from = nodeReference(edge.from, `${path}.from`, labels), to = nodeReference(edge.to, `${path}.to`, labels);
    if (from === to) throw new TypeError(`${path} must join two different nodes`);
    if (memberSet.has(from) && memberSet.has(to)) throw new TypeError(`${path} joins two members of the conclusion, which its loop already joins`);
    const pair = [from, to].sort().join("\u0000");
    if (pairs.has(pair)) throw new TypeError(`${path} repeats a link between ${from} and ${to}`);
    pairs.add(pair);
    return { from, to };
  });
  return { ...presentationText(value), nodes, edges, conclusion };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPinboard(parameters, measureText, options, localize);
  return { body: React.createElement(PinboardBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
