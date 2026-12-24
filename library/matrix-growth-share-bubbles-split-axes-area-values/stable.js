import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  NUMERIC_AXIS_SCHEMA,
  PLOT_STYLE_OPTIONS,
  presentationText,
  presentationInstruction,
  requireObject,
  requiredText,
  requireList,
  requireDistinctText,
  validNumericAxis,
  requiredNumber,
  optionalUnit,
} from "svgdiagram-ai/kit";
import {
  layoutGrowthShareBubbles,
  GrowthShareBubblesBody,
} from "./matrix-growth-share-bubbles-split-axes-area-values.jsx";

export const id = "matrix-growth-share-bubbles-split-axes-area-values";

const LIMITS = Object.freeze({ nodes: { min: 2, max: 8 }, text: 24, label: 32, prefix: 3, suffix: 12 });

export const systemInstruction = `Show ${LIMITS.nodes.min} to ${LIMITS.nodes.max} distinct entries as bubbles on two numeric axes divided into four named quadrants, where each bubble's area shows a third amount: a product or business-unit portfolio (relative market share against market growth, sized by revenue), a project portfolio (value against effort, sized by budget), customer segments (purchase frequency against spend, sized by customer count), or markets (attractiveness against competitive strength, sized by market size). xAxis and yAxis each have a label of 1–${LIMITS.text} characters and an optional unit of 1–12. xSplit and ySplit are the supplied finite dividing lines in axis units; never infer them from medians or averages. quadrants holds exactly four distinct names of 1–${LIMITS.text} characters in this order of meaning: high y with low x, high y with high x, low y with low x, low y with high x (so a growth-share matrix with share on x is Question marks, Stars, Dogs, Cash cows). An entry with x equal to xSplit counts as high x, and y equal to ySplit as high y. Set xReversed to true only when the request explicitly asks for high x values on the left (the classic growth-share layout); naming a BCG or growth-share matrix alone is not such a request. The quadrant order stays the same either way. valueLabel of 1–${LIMITS.text} characters names what bubble area shows (such as Revenue), and every value shares one unit: an optional prefix of 1–${LIMITS.prefix} characters (such as $) and an optional suffix of 1–${LIMITS.suffix} characters (such as M or customers); omit them when the request gives none, never send empty text. Each node has a label of 1–${LIMITS.label} characters (keep long compound words whole), finite x and y, and a finite nonnegative value; a zero value is listed and marked without a disk. Numbers come only from the request; never invent coordinates, amounts or thresholds. ${presentationInstruction("that names the portfolio or set of entries")}`;

const TEXT = { type: "string", minLength: 1, maxLength: LIMITS.text };
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    xAxis: NUMERIC_AXIS_SCHEMA,
    yAxis: NUMERIC_AXIS_SCHEMA,
    xSplit: { type: "number" },
    ySplit: { type: "number" },
    xReversed: { type: "boolean" },
    quadrants: { type: "array", items: TEXT, minItems: 4, maxItems: 4 },
    valueLabel: TEXT,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    nodes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string", minLength: 1, maxLength: LIMITS.label },
          x: { type: "number" },
          y: { type: "number" },
          value: { type: "number", minimum: 0 },
        },
        required: ["label", "x", "y", "value"],
      },
      minItems: LIMITS.nodes.min,
      maxItems: LIMITS.nodes.max,
    },
  },
  required: ["xAxis", "yAxis", "xSplit", "ySplit", "quadrants", "valueLabel", "nodes"],
};

export const options = {
  ...PLOT_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validReversed(value) {
  if (value !== undefined && typeof value !== "boolean") throw new TypeError("xReversed must be true or false");
  return value === true;
}

export function validate(v) {
  requireObject(v, "parameters");
  const xAxis = validNumericAxis(v.xAxis, "xAxis"),
    yAxis = validNumericAxis(v.yAxis, "yAxis"),
    xSplit = requiredNumber(v.xSplit, "xSplit"),
    ySplit = requiredNumber(v.ySplit, "ySplit"),
    xReversed = validReversed(v.xReversed);
  requireList(v.quadrants, "quadrants", { min: 4, max: 4, noun: "quadrants" });
  const quadrants = v.quadrants.map((q, i) => requiredText(q, `quadrants[${i}]`, { max: LIMITS.text }));
  requireDistinctText(quadrants, "quadrants");
  const valueLabel = requiredText(v.valueLabel, "valueLabel", { max: LIMITS.text }),
    prefix = optionalUnit(v.prefix, "prefix", { max: LIMITS.prefix }),
    suffix = optionalUnit(v.suffix, "suffix", { max: LIMITS.suffix });
  requireList(v.nodes, "nodes", { ...LIMITS.nodes, noun: "entries" });
  const nodes = v.nodes.map((n, i) => {
    requireObject(n, `nodes[${i}]`);
    return {
      label: requiredText(n.label, `nodes[${i}].label`, { max: LIMITS.label }),
      x: requiredNumber(n.x, `nodes[${i}].x`),
      y: requiredNumber(n.y, `nodes[${i}].y`),
      value: requiredNumber(n.value, `nodes[${i}].value`, { min: 0 }),
    };
  });
  requireDistinctText(nodes.map((n) => n.label), "nodes[].label");
  if (!nodes.some((n) => n.value > 0)) throw new TypeError("At least one nodes[].value must be above zero to size the bubbles");
  return {
    ...presentationText(v),
    xAxis,
    yAxis,
    xSplit,
    ySplit,
    ...(xReversed && { xReversed }),
    quadrants,
    valueLabel,
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
    nodes,
  };
}

export function render({ title, subtext, ...v }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutGrowthShareBubbles(v, measureText, options, localize);
  return {
    body: React.createElement(GrowthShareBubblesBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
