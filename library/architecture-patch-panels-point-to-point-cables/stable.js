import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredExactText,
  requiredText,
} from "svgdiagram-ai/kit";
import { PatchPanelsBody, layoutPatchPanels } from "./architecture-patch-panels-point-to-point-cables.jsx";

export const id = "architecture-patch-panels-point-to-point-cables";

const LIMITS = Object.freeze({ nodes: { min: 2, max: 7 }, edges: { min: 3, max: 16 }, linksPerNode: 4, name: 24, node: 22 });

export const systemInstruction = `Show the point-to-point links between two groups as two patch panels facing each other, one labelled port per node, with every link drawn as one cable plugged into a port on each panel and sagging between them; each port shows how many links it carries and a note states the total links and how many cables cross. Use for how tangled the connections between two groups are: applications wired to back-office systems, data feeds between producers and consumers, staff with dotted-line reporting to managers in another unit, suppliers serving plants.
Give the left group and the right group, each with a name of 1 to ${LIMITS.name} characters and ${LIMITS.nodes.min} to ${LIMITS.nodes.max} node names of 1 to ${LIMITS.node} characters, in the order their ports should run from top to bottom; every node name is different across both groups. Give ${LIMITS.edges.min} to ${LIMITS.edges.max} edges, each joining one left node (from) to one right node (to) by their exact names, each pair at most once, and at most ${LIMITS.linksPerNode} edges per node. Include only links the request states; never invent links or numbers.
${presentationInstruction("that names the connections")}`;

const sideProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  nodes: { type: "array", minItems: LIMITS.nodes.min, maxItems: LIMITS.nodes.max, items: { type: "string", minLength: 1, maxLength: LIMITS.node } },
};
const sideSchema = { type: "object", additionalProperties: false, properties: sideProperties, required: ["name", "nodes"] };

const edgeProperties = {
  from: { type: "string", minLength: 1, maxLength: LIMITS.node, description: "Exact name of a node in the left group." },
  to: { type: "string", minLength: 1, maxLength: LIMITS.node, description: "Exact name of a node in the right group." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    left: sideSchema,
    right: sideSchema,
    edges: { type: "array", minItems: LIMITS.edges.min, maxItems: LIMITS.edges.max, items: { type: "object", additionalProperties: false, properties: edgeProperties, required: ["from", "to"] } },
  },
  required: ["left", "right", "edges"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validSide(side, path) {
  requireKnownFields(side, path, sideProperties);
  return {
    name: requiredText(side.name, `${path}.name`, { max: LIMITS.name }),
    nodes: requireList(side.nodes, `${path}.nodes`, { ...LIMITS.nodes, noun: "nodes" }).map((node, index) => requiredExactText(node, `${path}.nodes[${index}]`, { max: LIMITS.node })),
  };
}

function validEdge(edge, index, left, right) {
  const path = `edges[${index}]`;
  requireKnownFields(edge, path, edgeProperties);
  const from = requiredExactText(edge.from, `${path}.from`, { max: LIMITS.node });
  const to = requiredExactText(edge.to, `${path}.to`, { max: LIMITS.node });
  if (!left.nodes.includes(from)) throw new TypeError(`${path}.from "${from}" must name a node of the left group`);
  if (!right.nodes.includes(to)) throw new TypeError(`${path}.to "${to}" must name a node of the right group`);
  return { from, to };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const left = validSide(value.left, "left"), right = validSide(value.right, "right");
  requireDistinctText([...left.nodes, ...right.nodes], "node names across both groups");
  const edges = requireList(value.edges, "edges", { ...LIMITS.edges, noun: "edges" }).map((edge, index) => validEdge(edge, index, left, right));
  const pairs = new Set();
  edges.forEach(({ from, to }) => {
    const key = JSON.stringify([from, to]);
    if (pairs.has(key)) throw new TypeError(`edges join "${from}" and "${to}" more than once`);
    pairs.add(key);
  });
  [...left.nodes, ...right.nodes].forEach((node) => {
    const count = edges.filter((edge) => edge.from === node || edge.to === node).length;
    if (count > LIMITS.linksPerNode) throw new TypeError(`"${node}" has ${count} edges; maximum is ${LIMITS.linksPerNode}`);
  });
  return { ...presentationText(value), left, right, edges };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPatchPanels(parameters, measureText, options, localize);
  return { body: React.createElement(PatchPanelsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
