import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireChoice, requireDistinctText, requireKnownFields, requireList, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./strategy-hoshin-deployment.jsx";

export const id = "strategy-hoshin-deployment";
const groups = ["goals","objectives","priorities","measures"];
const strengths = ["primary","supporting"];
const nodesFields = {
  id: {"type": "string", "minLength": 1, "maxLength": 12},
  label: {"type": "string", "minLength": 1, "maxLength": 27},
  kind: {type: "string", enum: groups},
};
const edgesFields = {
  from: {"type": "string", "minLength": 1, "maxLength": 12},
  to: {"type": "string", "minLength": 1, "maxLength": 12},
  kind: {type: "string", enum: strengths},
};
export const systemInstruction = `Trace supplied goals, objectives, priorities and measures in a four-way correlation matrix. Give 2–5 nodes of each kind (8–20 overall), each with a globally unique exact id of 1–12 characters and a distinct label of 1–27 characters. Give 4–100 edges, naming exact from and to IDs in adjacent kinds around the X and the supplied kind primary or supporting. Each pair has at most one edge. Retain every supplied relationship and its original strength. Never invent or strengthen a relationship. ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    nodes: { type: "array", minItems: 8, maxItems: 20, items: { type: "object", additionalProperties: false, properties: nodesFields, required: Object.keys(nodesFields) } },
    edges: { type: "array", minItems: 4, maxItems: 100, description: "Every supplied relationship across all four adjacent-group pairs. Preserve the endpoints, strength and source order of each edge.", items: { type: "object", additionalProperties: false, properties: edgesFields, required: Object.keys(edgesFields) } },
  },
  required: ["nodes", "edges"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const nodes = requireList(input.nodes, "nodes", { min: 8, max: 20, noun: "nodes" }).map((item, i) => {
    const field = `nodes[${i}]`;
    requireKnownFields(item, field, nodesFields);
    return {
      id: requiredExactText(item.id, field + ".id", { max: 12 }),
      label: requiredText(item.label, field + ".label", { max: 27 }),
      kind: requireChoice(item.kind, field + ".kind", groups),
    };
  });
  requireDistinctText(nodes.map(item => item.label), "nodes labels");
  const edges = requireList(input.edges, "edges", { min: 4, max: 100, noun: "edges" }).map((item, i) => {
    const field = `edges[${i}]`;
    requireKnownFields(item, field, edgesFields);
    return {
      from: requiredExactText(item.from, field + ".from", { max: 12 }),
      to: requiredExactText(item.to, field + ".to", { max: 12 }),
      kind: requireChoice(item.kind, field + ".kind", strengths),
    };
  });

  const byId = new Map(nodes.map(n => [n.id,n]));
  if (byId.size !== nodes.length) throw new TypeError("nodes need unique ids");
  for (const group of groups) {
    const count=nodes.filter(n=>n.kind===group).length;
    if (count<2 || count>5) throw new TypeError("each strategy group needs two to five items");
  }
  const pairs=new Set();
  for (const e of edges) {
    const a=byId.get(e.from), b=byId.get(e.to);
    const key=JSON.stringify([e.from,e.to].sort());
    if (!a || !b || Math.abs(groups.indexOf(a.kind)-groups.indexOf(b.kind))%2!==1 || pairs.has(key)) throw new TypeError("edges need unique adjacent-group relationships");
    pairs.add(key);
  }
  return { ...presentationText(input), nodes, edges };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(parameters, measureText, options, localize);
  return { body: React.createElement(Body, { layout, localize }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
