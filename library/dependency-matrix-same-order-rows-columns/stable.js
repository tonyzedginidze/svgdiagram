import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireObject,
  requiredText,
  requireList,
  requireDistinctText,
  TABLE_STYLE_OPTIONS,
} from "svgdiagram-ai/kit";
import {
  layoutDependencyMatrix,
  DependencyMatrixBody,
} from "./dependency-matrix-same-order-rows-columns.jsx";
export const id = "dependency-matrix-same-order-rows-columns";
export const systemInstruction = `Show a directed binary dependency matrix with two to eight distinct node names of 1–24 characters in supplied order, repeated in identical row and column order. Supply zero to twenty-four distinct directed edges with exact from/to node references. An edge from A to B means A depends on B: mark row A, column B. Do not transpose that convention or add transitive edges. Self references are outside this matrix. Cycles and reciprocal dependencies are allowed. An absent edge means no supplied dependency, not proven independence. Never invent source numbers, dates, assignments or relationships. ${presentationInstruction("that names the supplied subject")}`;
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    nodes: {
      type: "array",
      items: {
        type: "string",
        minLength: 1,
        maxLength: 24,
      },
      minItems: 2,
      maxItems: 8,
    },
    edges: {
      type: "array",
      items: {
        type: "object",
        properties: {
          from: {
            type: "string",
            minLength: 1,
            maxLength: 24,
          },
          to: {
            type: "string",
            minLength: 1,
            maxLength: 24,
          },
        },
        required: ["from", "to"],
      },
      minItems: 0,
      maxItems: 24,
    },
  },
  required: ["nodes", "edges"],
};
export const options = {
  ...TABLE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(v) {
  requireObject(v, "parameters");
  requireList(v.nodes, "nodes", { min: 2, max: 8, noun: "nodes" });
  const nodes = v.nodes.map((x, i) =>
    requiredText(x, `nodes[${i}]`, { max: 24 }),
  );
  requireDistinctText(nodes, "nodes");
  requireList(v.edges, "edges", { min: 0, max: 24, noun: "edges" });
  const seen = new Set();
  const edges = v.edges.map((e, i) => {
    requireObject(e, `edges[${i}]`);
    const from = requiredText(e.from, `edges[${i}].from`, { max: 24 }),
      to = requiredText(e.to, `edges[${i}].to`, { max: 24 });
    if (!nodes.includes(from) || !nodes.includes(to) || from === to)
      throw new TypeError(
        "Every edge must reference two different supplied nodes exactly",
      );
    const key = JSON.stringify([from, to]);
    if (seen.has(key)) throw new TypeError("Dependency edges must not repeat");
    seen.add(key);
    return { from, to };
  });
  return { ...presentationText(v), nodes, edges };
}
export function render({ title, subtext, ...v }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDependencyMatrix(v, measureText, options, localize);
  return {
    body: React.createElement(DependencyMatrixBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}
export default {
  id,
  systemInstruction,
  responseSchema,
  options,
  validate,
  render,
};
