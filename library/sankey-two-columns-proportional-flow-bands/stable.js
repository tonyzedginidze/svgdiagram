import React from "react";
import {
  englishLabels,
  PLOT_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  requiredText,
  requiredNumber,
  requireObject,
  requireList,
  requireDistinctText,
  presentationText,
  presentationInstruction,
  sumAmounts,
  optionalUnit,
} from "svgdiagram-ai/kit";
import {
  SankeyBody,
  layoutSankey,
} from "./sankey-two-columns-proportional-flow-bands.jsx";
export const id = "sankey-two-columns-proportional-flow-bands";
export const systemInstruction = `Show supplied positive quantities flowing left to right between two ordered columns. Give sources and destinations as one to four distinct names each of 1–24 characters, and edges as one to eight distinct pairs with exact from source name, exact to destination name, and finite positive value. Every edge uses the same quantity and optional unit of 1–12 characters. Preserve membership, order and values; derive each node total from its actual edges, including zero for unused supplied nodes. The total of all edge values must be finite. Never invent missing flows to balance columns, merge named nodes, infer intermediate stages or invent quantities. Band thickness shows value on one shared scale. ${presentationInstruction("that names the measured flow")}`;
const names = {
  type: "array",
  minItems: 1,
  maxItems: 4,
  items: { type: "string", minLength: 1, maxLength: 24 },
};
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: 12 },
    sources: names,
    destinations: names,
    edges: {
      type: "array",
      minItems: 1,
      maxItems: 8,
      items: {
        type: "object",
        properties: {
          from: { type: "string", minLength: 1, maxLength: 24 },
          to: { type: "string", minLength: 1, maxLength: 24 },
          value: { type: "number", exclusiveMinimum: 0 },
        },
        required: ["from", "to", "value"],
      },
    },
  },
  required: ["sources", "destinations", "edges"],
};
export const options = {
  ...Object.fromEntries(
    Object.entries(PLOT_STYLE_OPTIONS).filter(([key]) => key !== "colors"),
  ),
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(v) {
  requireObject(v, "parameters");
  const columns = {};
  for (const key of ["sources", "destinations"]) {
    requireList(v[key], key, { min: 1, max: 4, noun: "nodes" });
    columns[key] = v[key].map((x, i) =>
      requiredText(x, `${key}[${i}]`, { max: 24 }),
    );
    requireDistinctText(columns[key], key);
  }
  requireList(v.edges, "edges", { min: 1, max: 8, noun: "flows" });
  const seen = new Set();
  const edges = v.edges.map((e, i) => {
    requireObject(e, `edges[${i}]`);
    const from = requiredText(e.from, `edges[${i}].from`, { max: 24 }),
      to = requiredText(e.to, `edges[${i}].to`, { max: 24 }),
      value = requiredNumber(e.value, `edges[${i}].value`);
    if (value <= 0) throw new TypeError("flow values must be positive");
    if (!columns.sources.includes(from) || !columns.destinations.includes(to))
      throw new TypeError(
        "flow endpoints must reference exact supplied column names",
      );
    const pair = JSON.stringify([from, to]);
    if (seen.has(pair)) throw new TypeError("flow pairs must not repeat");
    seen.add(pair);
    return { from, to, value };
  });
  if (!Number.isFinite(sumAmounts(edges.map((e) => e.value))))
    throw new TypeError("flow total must be finite");
  const unit = optionalUnit(v.unit, "unit", { max: 12 });
  return {
    ...presentationText(v),
    ...columns,
    ...(unit !== undefined && { unit }),
    edges,
  };
}
export function render({ title, subtext, ...v }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSankey(v, measureText, options, localize);
  return {
    body: React.createElement(SankeyBody, { layout, options }),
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
