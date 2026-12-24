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
  requirePercentageTotal,
} from "svgdiagram-ai/kit";
import {
  TernaryBody,
  layoutTernary,
} from "./ternary-triangle-proportional-points-side-key.jsx";
export const id = "ternary-triangle-proportional-points-side-key";
export const systemInstruction = `Plot one to eight supplied three-part percentage compositions in an equilateral triangle. Give exactly three distinct poles, labels of 1–24 characters, ordered top, bottom left, bottom right. Give distinct nodes with label of 1–24 and exactly three numeric values in that pole order, each between 0 and 100 and summing to exactly 100. Zero and pure 100% compositions are valid. Preserve supplied labels, order and percentages; never normalize an incomplete total, invent shares or move points. Coincident compositions share a numbered marker, and the side key retains each entry. ${presentationInstruction("that names the compositions")}`;
const text = { type: "string", minLength: 1, maxLength: 24 };
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    poles: { type: "array", minItems: 3, maxItems: 3, items: text },
    nodes: {
      type: "array",
      minItems: 1,
      maxItems: 8,
      items: {
        type: "object",
        properties: {
          label: text,
          values: {
            type: "array",
            minItems: 3,
            maxItems: 3,
            items: { type: "number", minimum: 0, maximum: 100 },
          },
        },
        required: ["label", "values"],
      },
    },
  },
  required: ["poles", "nodes"],
};
export const options = {
  ...PLOT_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(v) {
  requireObject(v, "parameters");
  requireList(v.poles, "poles", { min: 3, max: 3, noun: "corners" });
  const poles = v.poles.map((p, i) =>
    requiredText(p, `poles[${i}]`, { max: 24 }),
  );
  requireDistinctText(poles, "poles");
  requireList(v.nodes, "nodes", { min: 1, max: 8, noun: "compositions" });
  const nodes = v.nodes.map((n, i) => {
    requireObject(n, `nodes[${i}]`);
    requireList(n.values, `nodes[${i}].values`, {
      min: 3,
      max: 3,
      noun: "percentages",
    });
    const values = n.values.map((x, j) =>
      requiredNumber(x, `nodes[${i}].values[${j}]`, { min: 0, max: 100 }),
    );
    requirePercentageTotal(values, `nodes[${i}].values`);
    return {
      label: requiredText(n.label, `nodes[${i}].label`, { max: 24 }),
      values,
    };
  });
  requireDistinctText(
    nodes.map((n) => n.label),
    "nodes[].label",
  );
  return { ...presentationText(v), poles, nodes };
}
export function render({ title, subtext, ...v }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTernary(v, measureText, options, localize);
  return {
    body: React.createElement(TernaryBody, { layout, options }),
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
