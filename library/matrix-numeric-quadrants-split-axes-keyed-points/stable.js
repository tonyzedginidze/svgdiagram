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
  PLOT_STYLE_OPTIONS,
  validNumericAxis,
  requiredNumber,
} from "svgdiagram-ai/kit";
import {
  layoutNumericQuadrants,
  NumericQuadrantsBody,
} from "./matrix-numeric-quadrants-split-axes-keyed-points.jsx";
export const id = "matrix-numeric-quadrants-split-axes-keyed-points";
export const systemInstruction = `Show one to eight distinct supplied observations with label of 1–24 and finite x/y on two numeric axes. Each axis has label of 1–24 and optional unit of 1–12. xSplit and ySplit are supplied finite numeric dividing lines; never infer thresholds from the median or invent priority. Exactly four distinct supplied quadrant names of 1–24 follow upper-left, upper-right, lower-left, lower-right order. At a divider, x equal to xSplit belongs to the right and y equal to ySplit belongs above. Preserve coordinates, wording and order; marker keys show exact coordinate and derived quadrant membership. Coincident points retain all names. Never invent source numbers, dates, assignments or relationships. ${presentationInstruction("that names the supplied subject")}`;
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    xAxis: {
      type: "object",
      properties: {
        label: {
          type: "string",
          minLength: 1,
          maxLength: 24,
        },
        unit: {
          type: "string",
          minLength: 1,
          maxLength: 12,
        },
      },
      required: ["label"],
    },
    yAxis: {
      type: "object",
      properties: {
        label: {
          type: "string",
          minLength: 1,
          maxLength: 24,
        },
        unit: {
          type: "string",
          minLength: 1,
          maxLength: 12,
        },
      },
      required: ["label"],
    },
    xSplit: {
      type: "number",
    },
    ySplit: {
      type: "number",
    },
    quadrants: {
      type: "array",
      items: {
        type: "string",
        minLength: 1,
        maxLength: 24,
      },
      minItems: 4,
      maxItems: 4,
    },
    nodes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: {
            type: "string",
            minLength: 1,
            maxLength: 24,
          },
          x: {
            type: "number",
          },
          y: {
            type: "number",
          },
        },
        required: ["label", "x", "y"],
      },
      minItems: 1,
      maxItems: 8,
    },
  },
  required: ["xAxis", "yAxis", "xSplit", "ySplit", "quadrants", "nodes"],
};
export const options = {
  ...PLOT_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(v) {
  requireObject(v, "parameters");
  const xAxis = validNumericAxis(v.xAxis, "xAxis"),
    yAxis = validNumericAxis(v.yAxis, "yAxis"),
    xSplit = requiredNumber(v.xSplit, "xSplit"),
    ySplit = requiredNumber(v.ySplit, "ySplit");
  requireList(v.quadrants, "quadrants", { min: 4, max: 4, noun: "quadrants" });
  const quadrants = v.quadrants.map((q, i) =>
    requiredText(q, `quadrants[${i}]`, { max: 24 }),
  );
  requireDistinctText(quadrants, "quadrants");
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
    xAxis,
    yAxis,
    xSplit,
    ySplit,
    quadrants,
    nodes,
  };
}
export function render({ title, subtext, ...v }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutNumericQuadrants(v, measureText, options, localize);
  return {
    body: React.createElement(NumericQuadrantsBody, { layout, options }),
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
