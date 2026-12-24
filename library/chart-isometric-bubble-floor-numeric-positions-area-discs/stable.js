import React from "react";
import {
  englishLabels,
  NUMERIC_AXIS_SCHEMA,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredNumber,
  requiredText,
  validNumericAxis,
} from "svgdiagram-ai/kit";
import {
  BubbleFloorBody,
  layoutBubbleFloor,
} from "./chart-isometric-bubble-floor-numeric-positions-area-discs.jsx";

export const id = "chart-isometric-bubble-floor-numeric-positions-area-discs";

const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const nodeProperties = {
  label: text(20),
  x: { type: "number" },
  y: { type: "number" },
  value: { type: "number", minimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    xAxis: { ...NUMERIC_AXIS_SCHEMA, additionalProperties: false },
    yAxis: { ...NUMERIC_AXIS_SCHEMA, additionalProperties: false },
    valueLabel: text(24),
    prefix: text(3),
    suffix: text(12),
    nodes: {
      type: "array",
      minItems: 2,
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        properties: nodeProperties,
        required: ["label", "x", "y", "value"],
      },
    },
  },
  required: ["xAxis", "yAxis", "valueLabel", "nodes"],
};

export const systemInstruction = `Compare two or three supplied observations as shallow solid bubbles on a numeric floor. The visible roof center shows the two numeric positions, and disc top area shows one third amount; uniform thickness carries no data and never offsets the visible center. Zero markers use that same numeric datum. Suitable for acquisition channels by cost and conversion sized by spend, stores by traffic and sales sized by staffing, or products by growth and margin sized by revenue. Give xAxis and yAxis, each with label of 1–24 characters and an optional supplied unit of 1–12. Give valueLabel of 1–24 characters naming the area measure. Optional prefix of 1–3 and suffix of 1–12 characters supply its common currency and unit. Give nodes in source order, each with a distinct label of 1–20, finite x and y, and a finite nonnegative value in that common area unit. Preserve signed coordinates and exact amounts. A zero size is an open marker at its actual position; all-zero sizes remain zero. Never move observations to prevent overlap or inflate a small positive disc. Never invent values, units, thresholds, priorities, trends or dates. ${presentationInstruction("that names the supplied observations")}`;

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish,
  accent: { type: "color", label: "Disc color", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireKnownFields(value.xAxis, "xAxis", NUMERIC_AXIS_SCHEMA.properties);
  requireKnownFields(value.yAxis, "yAxis", NUMERIC_AXIS_SCHEMA.properties);
  const prefix = optionalUnit(value.prefix, "prefix", { max: 3 });
  const suffix = optionalUnit(value.suffix, "suffix", { max: 12 });
  const nodes = requireList(value.nodes, "nodes", { min: 2, max: 3, noun: "observations" })
    .map((node, index) => {
      const field = `nodes[${index}]`;
      requireKnownFields(node, field, nodeProperties);
      return {
        label: requiredText(node.label, `${field}.label`, { max: 20 }),
        x: requiredNumber(node.x, `${field}.x`),
        y: requiredNumber(node.y, `${field}.y`),
        value: requiredNumber(node.value, `${field}.value`, { min: 0 }),
      };
    });
  requireDistinctText(nodes.map(node => node.label), "nodes[].label");
  return {
    ...presentationText(value),
    xAxis: validNumericAxis(value.xAxis, "xAxis"),
    yAxis: validNumericAxis(value.yAxis, "yAxis"),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: 24 }),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
    nodes,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBubbleFloor(parameters, measureText, options, localize);
  return {
    body: React.createElement(BubbleFloorBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
