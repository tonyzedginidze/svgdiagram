import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  NUMERIC_AXIS_SCHEMA,
  PLOT_STYLE_OPTIONS,
  presentationText,
  presentationInstruction,
  requireObject,
  requireKnownFields,
  requiredText,
  requireList,
  requireDistinctText,
  validNumericAxis,
  requiredNumber,
} from "svgdiagram-ai/kit";
import {
  layoutMovementMatrix,
  MovementMatrixBody,
} from "./matrix-movement-arrows-current-target-positions.jsx";

export const id = "matrix-movement-arrows-current-target-positions";
export const systemInstruction = `Show three to ten distinct entries on two numeric axes divided into four named quadrants, each at its current position with an optional arrow to a planned or later position: a portfolio repositioning plan (customer value against profitability), a capability shift (maturity against importance), or account migration (spend against engagement). Each axis has label of 1–24 and optional unit of 1–12. xSplit and ySplit are supplied finite dividing lines in axis units; never infer them from medians or averages. Exactly four distinct quadrant names of 1–24 follow upper-left, upper-right, lower-left, lower-right order. At a divider, x equal to xSplit belongs to the right and y equal to ySplit belongs above. currentLabel of 1–16 names the current positions and targetLabel of 1–16 names the destinations in the key, in the request's language (such as Today and 2029 plan); targetLabel is given exactly when some entry has a destination. Numbered keys link each plotted entry to its complete name and quadrant movement in the adjacent ledger; numbering is identification, never ranking. Each node has label of 1–24, finite current x and y, and destination only when the request supplies where it moves: an object with its own finite x and y. An entry without a destination stays where it is. Numbers come only from the request; never invent positions, destinations or thresholds. ${presentationInstruction("that names the portfolio or plan")}`;

const TEXT_24 = { type: "string", minLength: 1, maxLength: 24 };
const KEY_TEXT = { type: "string", minLength: 1, maxLength: 16 };
const POSITION_SCHEMA = {
  type: "object",
  properties: { x: { type: "number" }, y: { type: "number" } },
  required: ["x", "y"],
  additionalProperties: false,
};
const NODE_SCHEMA = {
  type: "object",
  properties: {
    label: TEXT_24,
    x: { type: "number" },
    y: { type: "number" },
    destination: POSITION_SCHEMA,
  },
  required: ["label", "x", "y"],
  additionalProperties: false,
};
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    xAxis: NUMERIC_AXIS_SCHEMA,
    yAxis: NUMERIC_AXIS_SCHEMA,
    xSplit: { type: "number" },
    ySplit: { type: "number" },
    quadrants: { type: "array", items: TEXT_24, minItems: 4, maxItems: 4 },
    currentLabel: KEY_TEXT,
    targetLabel: KEY_TEXT,
    nodes: { type: "array", items: NODE_SCHEMA, minItems: 3, maxItems: 10 },
  },
  required: ["xAxis", "yAxis", "xSplit", "ySplit", "quadrants", "currentLabel", "nodes"],
};

export const options = {
  ...Object.fromEntries(Object.entries(PLOT_STYLE_OPTIONS).filter(([name]) => !["colors", "palette"].includes(name))),
  accent: { type: "color", label: "Accent", optional: true },
};

function validDestination(value, field) {
  requireKnownFields(value, field, POSITION_SCHEMA.properties);
  return { x: requiredNumber(value.x, `${field}.x`), y: requiredNumber(value.y, `${field}.y`) };
}

export function validate(v) {
  requireObject(v, "parameters");
  const xAxis = validNumericAxis(v.xAxis, "xAxis"),
    yAxis = validNumericAxis(v.yAxis, "yAxis"),
    xSplit = requiredNumber(v.xSplit, "xSplit"),
    ySplit = requiredNumber(v.ySplit, "ySplit");
  requireList(v.quadrants, "quadrants", { min: 4, max: 4, noun: "quadrants" });
  const quadrants = v.quadrants.map((q, i) => requiredText(q, `quadrants[${i}]`, { max: 24 }));
  requireDistinctText(quadrants, "quadrants");
  requireList(v.nodes, "nodes", { min: 3, max: 10, noun: "entries" });
  const nodes = v.nodes.map((n, i) => {
    requireKnownFields(n, `nodes[${i}]`, NODE_SCHEMA.properties);
    return {
      label: requiredText(n.label, `nodes[${i}].label`, { max: 24 }),
      x: requiredNumber(n.x, `nodes[${i}].x`),
      y: requiredNumber(n.y, `nodes[${i}].y`),
      ...(n.destination !== undefined && { destination: validDestination(n.destination, `nodes[${i}].destination`) }),
    };
  });
  requireDistinctText(nodes.map((n) => n.label), "nodes[].label");
  for (const [i, n] of nodes.entries()) {
    if (n.destination && n.destination.x === n.x && n.destination.y === n.y)
      throw new TypeError(`nodes[${i}].destination equals its current position; leave destination out for an entry that does not move`);
  }
  const currentLabel = requiredText(v.currentLabel, "currentLabel", { max: 16 });
  const moves = nodes.some((n) => n.destination);
  if (!moves && v.targetLabel !== undefined) throw new TypeError("targetLabel is given only when some entry has a destination");
  const targetLabel = moves ? requiredText(v.targetLabel, "targetLabel", { max: 16 }) : undefined;
  if (moves) requireDistinctText([currentLabel, targetLabel], "currentLabel and targetLabel");
  return {
    ...presentationText(v),
    xAxis,
    yAxis,
    xSplit,
    ySplit,
    quadrants,
    currentLabel,
    ...(moves && { targetLabel }),
    nodes,
  };
}

export function render({ title, subtext, ...v }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMovementMatrix(v, measureText, options, localize);
  return {
    body: React.createElement(MovementMatrixBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
