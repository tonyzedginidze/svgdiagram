import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./project-critical-path-network.jsx";

export const id = "project-critical-path-network";
const nodesFields = {
  id: {"type": "string", "minLength": 1, "maxLength": 14},
  label: {"type": "string", "minLength": 1, "maxLength": 24},
  duration: {"type": "number", "minimum": 0.01, "maximum": 100000.0},
};
const edgesFields = {
  from: {"type": "string", "minLength": 1, "maxLength": 14},
  to: {"type": "string", "minLength": 1, "maxLength": 14},
};
export const systemInstruction = `Compute early and late dates on a finish-to-start activity network. Critical activities and the dependency links that bind them share a single visual emphasis. Supply activities with durations in one time unit and directed prerequisite edges. No lags, date constraints or resource leveling. The project begins at time zero. Preserve supplied values and labels. ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 13},
    nodes: { type: "array", minItems: 3, maxItems: 12, items: { type: "object", additionalProperties: false, properties: nodesFields, required: Object.keys(nodesFields) } },
    edges: { type: "array", minItems: 2, maxItems: 28, items: { type: "object", additionalProperties: false, properties: edgesFields, required: Object.keys(edgesFields) } },
  },
  required: ["unit", "nodes", "edges"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const unit = requiredText(input.unit, "unit", { max: 13 });
  const nodes = requireList(input.nodes, "nodes", { min: 3, max: 12, noun: "nodes" }).map((item, i) => {
    const field = `nodes[${i}]`;
    requireKnownFields(item, field, nodesFields);
    return {
      id: requiredText(item.id, field + ".id", { max: 14 }),
      label: requiredText(item.label, field + ".label", { max: 24 }),
      duration: requiredNumber(item.duration, field + ".duration", { min: 0.01, max: 100000.0 }),
    };
  });
  requireDistinctText(nodes.map(item => item.label), "nodes labels");
  const edges = requireList(input.edges, "edges", { min: 2, max: 28, noun: "edges" }).map((item, i) => {
    const field = `edges[${i}]`;
    requireKnownFields(item, field, edgesFields);
    return {
      from: requiredText(item.from, field + ".from", { max: 14 }),
      to: requiredText(item.to, field + ".to", { max: 14 }),
    };
  });

  const incoming=new Map(nodes.map(n=>[n.id,0])),out=new Map(nodes.map(n=>[n.id,new Set()]));
  if(incoming.size!==nodes.length) throw new TypeError("activity ids must be unique");
  for(const e of edges){
    if(!out.has(e.from)||!out.has(e.to)||out.get(e.from).has(e.to)) throw new TypeError("dependency links need existing endpoints and unique pairs");
    incoming.set(e.to,incoming.get(e.to)+1);out.get(e.from).add(e.to);
  }
  const queue=nodes.filter(n=>incoming.get(n.id)===0).map(n=>n.id);
  for(const id of queue) for(const next of out.get(id)){incoming.set(next,incoming.get(next)-1);if(!incoming.get(next)) queue.push(next);}
  if(queue.length!==nodes.length) throw new TypeError("activity dependencies cannot form a cycle");
  return { ...presentationText(input), unit, nodes, edges };
}
export function render(parameters, { measureText, label: localize = englishLabels }) {
  const layout = measure(parameters, measureText, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
