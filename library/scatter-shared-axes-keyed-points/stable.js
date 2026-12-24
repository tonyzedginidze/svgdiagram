import React from "react";
import {
  englishLabels,
  PLOT_STYLE_OPTIONS,
  NUMERIC_AXIS_SCHEMA,
  STABLE_RESPONSE_PROPERTIES,
  validNumericAxis,
  requiredNumber,
  requiredText,
  requireObject,
  requireList,
  requireDistinctText,
  presentationText,
  presentationInstruction,
} from "svgdiagram-ai/kit";
import {
  ScatterBody,
  layoutScatter,
} from "./scatter-shared-axes-keyed-points.jsx";
export const id = "scatter-shared-axes-keyed-points";
export const systemInstruction = `Plot one to eight supplied named observations on two numeric axes, with equally sized markers. Give xAxis and yAxis, each with label (1–24 characters) and optional unit (1–12). Give nodes with distinct labels (1–24), finite x and y. Preserve values, units, label wording and order. Never infer a third size measure, invent observations, fit a regression or move points to avoid collisions. Numbered keys link markers to the exact coordinates in the side key; identical coordinates share a marker. ${presentationInstruction("that names the observations")}`;
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    xAxis: NUMERIC_AXIS_SCHEMA,
    yAxis: NUMERIC_AXIS_SCHEMA,
    nodes: {
      type: "array",
      minItems: 1,
      maxItems: 8,
      items: {
        type: "object",
        properties: {
          label: { type: "string", minLength: 1, maxLength: 24 },
          x: { type: "number" },
          y: { type: "number" },
        },
        required: ["label", "x", "y"],
      },
    },
  },
  required: ["xAxis", "yAxis", "nodes"],
};
export const options = {
  ...PLOT_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(v) {
  requireObject(v, "parameters");
  requireList(v.nodes, "nodes", { min: 1, max: 8, noun: "observations" });
  const nodes = v.nodes.map((n, i) => {
    requireObject(n, `nodes[${i}]`);
    return {
      label: requiredText(n.label, `nodes[${i}].label`, { max: 24 }),
      x: requiredNumber(n.x, `nodes[${i}].x`),
      y: requiredNumber(n.y, `nodes[${i}].y`),
    };
  });
  requireDistinctText(
    nodes.map((n) => n.label),
    "nodes[].label",
  );
  return {
    ...presentationText(v),
    xAxis: validNumericAxis(v.xAxis, "xAxis"),
    yAxis: validNumericAxis(v.yAxis, "yAxis"),
    nodes,
  };
}
export function render({ title, subtext, ...v }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutScatter(v, measureText, options, { language: localize.language });
  return {
    body: React.createElement(ScatterBody, { layout, options }),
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
