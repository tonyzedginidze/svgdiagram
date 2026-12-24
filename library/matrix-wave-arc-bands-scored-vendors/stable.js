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
  optionalText,
  optionalUnit,
  requireList,
  requireDistinctText,
  requireAllOrNone,
  validNumericAxis,
  requiredNumber,
} from "svgdiagram-ai/kit";
import { layoutWaveBands, WaveBandsBody } from "./matrix-wave-arc-bands-scored-vendors.jsx";

export const id = "matrix-wave-arc-bands-scored-vendors";
export const systemInstruction = `Show two to twelve scored entries on two numeric axes that share one scale from 0 to scoreMax, inside three or four concentric arc bands that widen from the bottom-left origin: a vendor evaluation (strategy against current offering), a supplier assessment (capability against delivery), candidate solutions or partners rated on two criteria. xAxis and yAxis each have label of 1–24 and optional unit of 1–12. scoreMax is the supplied positive top of the shared scale. rings holds three or four distinct band names of 1–20, innermost first (for example Challengers, Contenders, Strong performers, Leaders). The arcs are schematic and evenly spaced by distance from the origin, so an entry's band follows from its two scores, and a score exactly on an arc belongs to the outer band. Each node has label of 1–32 (the entry's name, a long product name in its common short form) and finite x and y from 0 to scoreMax, plus an optional nonnegative value drawn as marker area (such as market presence), given for every node or none; when values are given, valueLabel of 1–24 names them, with optional unit of 1–12 for those values (such as $B or users), never the scores' unit, which belongs on the axes. Scores and amounts come only from the request; never invent them or move an entry to change its band. ${presentationInstruction("that names the evaluation")}`;

const TEXT_24 = { type: "string", minLength: 1, maxLength: 24 };
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    xAxis: NUMERIC_AXIS_SCHEMA,
    yAxis: NUMERIC_AXIS_SCHEMA,
    scoreMax: { type: "number", exclusiveMinimum: 0 },
    rings: { type: "array", items: { type: "string", minLength: 1, maxLength: 20 }, minItems: 3, maxItems: 4 },
    valueLabel: TEXT_24,
    unit: { type: "string", minLength: 1, maxLength: 12 },
    nodes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string", minLength: 1, maxLength: 32 },
          x: { type: "number", minimum: 0 },
          y: { type: "number", minimum: 0 },
          value: { type: "number", minimum: 0 },
        },
        required: ["label", "x", "y"],
      },
      minItems: 2,
      maxItems: 12,
    },
  },
  required: ["xAxis", "yAxis", "scoreMax", "rings", "nodes"],
};

export const options = {
  ...PLOT_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(v) {
  requireObject(v, "parameters");
  const xAxis = validNumericAxis(v.xAxis, "xAxis"),
    yAxis = validNumericAxis(v.yAxis, "yAxis"),
    scoreMax = requiredNumber(v.scoreMax, "scoreMax", { min: Number.MIN_VALUE });
  requireList(v.rings, "rings", { min: 3, max: 4, noun: "bands" });
  const rings = v.rings.map((r, i) => requiredText(r, `rings[${i}]`, { max: 20 }));
  requireDistinctText(rings, "rings");
  requireList(v.nodes, "nodes", { min: 2, max: 12, noun: "entries" });
  const nodes = v.nodes.map((n, i) => {
    requireObject(n, `nodes[${i}]`);
    return {
      label: requiredText(n.label, `nodes[${i}].label`, { max: 32 }),
      x: requiredNumber(n.x, `nodes[${i}].x`, { min: 0, max: scoreMax }),
      y: requiredNumber(n.y, `nodes[${i}].y`, { min: 0, max: scoreMax }),
      ...(n.value !== undefined && { value: requiredNumber(n.value, `nodes[${i}].value`, { min: 0 }) }),
    };
  });
  requireDistinctText(nodes.map((n) => n.label), "nodes[].label");
  requireAllOrNone(nodes, "value", "nodes[].value must be given for every entry or for none");
  const hasValues = nodes[0].value !== undefined;
  const valueLabel = optionalText(v.valueLabel, "valueLabel", { max: 24 }),
    unit = optionalUnit(v.unit, "unit", { max: 12 });
  if (hasValues && valueLabel === undefined) throw new TypeError("valueLabel is required when nodes carry values; name what marker area shows");
  if (!hasValues && (valueLabel !== undefined || unit !== undefined)) throw new TypeError("valueLabel and unit name node values; supply them only with nodes[].value");
  if (hasValues && !nodes.some((n) => n.value > 0)) throw new TypeError("At least one nodes[].value must be above zero to size the markers");
  return {
    ...presentationText(v),
    xAxis,
    yAxis,
    scoreMax,
    rings,
    ...(valueLabel !== undefined && { valueLabel }),
    ...(unit !== undefined && { unit }),
    nodes,
  };
}

export function render({ title, subtext, ...v }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutWaveBands(v, measureText, options, localize);
  return {
    body: React.createElement(WaveBandsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
