import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredExactText, requiredNumber,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./strategy-wardley-landscape.jsx";

export const id = "strategy-wardley-landscape";
const labelField = { type: "string", minLength: 1, maxLength: 26 };
const nodesFields = {
  label: labelField,
  x: {"type": "number", "minimum": 0, "maximum": 100},
  y: {"type": "number", "minimum": 0, "maximum": 100},
};
const edgesFields = {
  from: { ...labelField, description: "Exact node label for the component that has the dependency." },
  to: { ...labelField, description: "Exact node label for the component it depends on." },
};
export const systemInstruction = `Position a service and its dependencies on 0–100 axes for evolution (x) and visibility to the user (y). Set need to the exact node label of the user need. Give 3 to 12 nodes with distinct supplied labels of 1 to 26 characters and their exact positions. Give 2 to 22 dependencies using the same node labels, from the component that needs something to the component it depends on. Show only the supplied positions and relationships. ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    need: { ...labelField, description: "Exact label of the supplied node representing the user need." },
    nodes: { type: "array", minItems: 3, maxItems: 12, items: { type: "object", additionalProperties: false, properties: nodesFields, required: Object.keys(nodesFields) } },
    edges: { type: "array", minItems: 2, maxItems: 22, items: { type: "object", additionalProperties: false, properties: edgesFields, required: Object.keys(edgesFields) } },
  },
  required: ["need", "nodes", "edges"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const need = requiredExactText(input.need, "need", { max: labelField.maxLength });
  const nodes = requireList(input.nodes, "nodes", { min: 3, max: 12, noun: "nodes" }).map((item, i) => {
    const field = `nodes[${i}]`;
    requireKnownFields(item, field, nodesFields);
    return {
      label: requiredExactText(item.label, field + ".label", { max: labelField.maxLength }),
      x: requiredNumber(item.x, field + ".x", { min: 0, max: 100 }),
      y: requiredNumber(item.y, field + ".y", { min: 0, max: 100 }),
    };
  });
  requireDistinctText(nodes.map(item => item.label), "nodes labels");
  const edges = requireList(input.edges, "edges", { min: 2, max: 22, noun: "edges" }).map((item, i) => {
    const field = `edges[${i}]`;
    requireKnownFields(item, field, edgesFields);
    return {
      from: requiredExactText(item.from, field + ".from", { max: labelField.maxLength }),
      to: requiredExactText(item.to, field + ".to", { max: labelField.maxLength }),
    };
  });

  const adjacency = new Map(nodes.map(({ label }) => [label, new Set()]));
  if (!adjacency.has(need)) throw new TypeError("need must equal a supplied node label");
  for (const { from, to } of edges) {
    const dependencies = adjacency.get(from);
    if (!dependencies || !adjacency.has(to) || from === to || dependencies.has(to)) {
      throw new TypeError("dependencies need distinct supplied node labels and unique pairs");
    }
    dependencies.add(to);
  }
  if(new Set(nodes.map(n=>n.x+","+n.y)).size!==nodes.length) throw new TypeError("components must occupy distinct map coordinates");
  const seen=new Set(),path=new Set();
  function visit(id){
    if(path.has(id)) throw new TypeError("dependencies must be acyclic");
    if(seen.has(id)) return;
    seen.add(id);path.add(id);
    for(const next of adjacency.get(id)) visit(next);
    path.delete(id);
  }
  visit(need);
  if(seen.size!==nodes.length) throw new TypeError("all components must support the named user need");
  return { ...presentationText(input), need, nodes, edges };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(parameters, measureText, options, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
