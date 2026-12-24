import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  matrixAxisSchema,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireChoice,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredNumber,
  requiredText,
  validateMatrixAxis,
} from "svgdiagram-ai/kit";
import { QUADRANT_POSITIONS, QuadrantBlocksBody, layoutQuadrantBlocks } from "./matrix-isometric-quadrant-tiles-exact-height-blocks.jsx";

export const id = "matrix-isometric-quadrant-tiles-exact-height-blocks";

const LIMITS = Object.freeze({ nodes: { min: 3, max: 10 }, perQuadrant: 5, title: 24, label: 24, valueLabel: 24, prefix: 3, suffix: 12 });

export const systemInstruction = `Show ${LIMITS.nodes.min} to ${LIMITS.nodes.max} entries sorted into the four quadrants of a 2×2 matrix laid flat as an isometric floor, each entry a block of the same footprint standing on its quadrant's tile, with its height exactly proportional to one supplied amount on a common scale: initiatives by impact and effort sized by cost, products by growth and margin sized by revenue, accounts by fit and intent sized by annual recurring revenue, or markets by attractiveness and readiness sized by market size.
xAxis and yAxis each have a label of 1–24 characters naming the criterion and distinct low and high ends of 1–20 characters (such as Low effort and High effort). Give exactly four quadrants, one for each position top-left, top-right, bottom-left and bottom-right, where top is the high end of yAxis and right the high end of xAxis; each has a distinct title of 1–${LIMITS.title} characters (such as Quick wins or Big bets).
valueLabel of 1–${LIMITS.valueLabel} characters names what block height shows (such as Annual revenue). Every value shares one unit: an optional prefix of 1–${LIMITS.prefix} characters (such as $) and an optional suffix of 1–${LIMITS.suffix} characters (such as M or k ARR); omit them when the request gives none.
Give nodes in the supplied order, each with a distinct label of 1–${LIMITS.label} characters, the exact position of its quadrant, and a finite value of zero or more. Membership is categorical: entries keep the supplied quadrant and order within it, never a position inside a quadrant. At most ${LIMITS.perQuadrant} nodes share a quadrant; a quadrant may stay empty, and an empty quadrant is never filled with invented entries. Preserve the request's classifications; never infer a quadrant from an entry's name. Numbers come only from the request; never invent, round or estimate amounts. ${presentationInstruction("that names the matrix")}`;

const nodeProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  quadrant: { type: "string", enum: QUADRANT_POSITIONS },
  value: { type: "number", minimum: 0 },
};
const quadrantProperties = {
  position: { type: "string", enum: QUADRANT_POSITIONS },
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    xAxis: matrixAxisSchema(),
    yAxis: matrixAxisSchema(),
    quadrants: {
      type: "array",
      minItems: 4,
      maxItems: 4,
      items: { type: "object", additionalProperties: false, properties: quadrantProperties, required: ["position", "title"] },
    },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    nodes: {
      type: "array",
      minItems: LIMITS.nodes.min,
      maxItems: LIMITS.nodes.max,
      items: { type: "object", additionalProperties: false, properties: nodeProperties, required: ["label", "quadrant", "value"] },
    },
  },
  required: ["xAxis", "yAxis", "quadrants", "valueLabel", "nodes"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validQuadrants(value) {
  const quadrants = requireList(value, "quadrants", { min: 4, max: 4, noun: "quadrants" }).map((quadrant, index) => {
    const field = `quadrants[${index}]`;
    requireObject(quadrant, field);
    requireKnownFields(quadrant, field, quadrantProperties);
    return { position: requireChoice(quadrant.position, `${field}.position`, QUADRANT_POSITIONS), title: requiredText(quadrant.title, `${field}.title`, { max: LIMITS.title }) };
  });
  requireDistinctText(quadrants.map((quadrant) => quadrant.title), "quadrant titles");
  return QUADRANT_POSITIONS.map((position) => {
    const matches = quadrants.filter((quadrant) => quadrant.position === position);
    if (matches.length !== 1) throw new TypeError(`quadrants must name each position once: ${QUADRANT_POSITIONS.join(", ")}`);
    return matches[0];
  });
}

function validNodes(value) {
  const nodes = requireList(value, "nodes", { ...LIMITS.nodes, noun: "nodes" }).map((node, index) => {
    const field = `nodes[${index}]`;
    requireObject(node, field);
    requireKnownFields(node, field, nodeProperties);
    return {
      label: requiredText(node.label, `${field}.label`, { max: LIMITS.label }),
      quadrant: requireChoice(node.quadrant, `${field}.quadrant`, QUADRANT_POSITIONS),
      value: requiredNumber(node.value, `${field}.value`, { min: 0 }),
    };
  });
  requireDistinctText(nodes.map((node) => node.label), "node labels");
  for (const position of QUADRANT_POSITIONS) {
    if (nodes.filter((node) => node.quadrant === position).length > LIMITS.perQuadrant) throw new TypeError(`At most ${LIMITS.perQuadrant} nodes may share the ${position} quadrant`);
  }
  return nodes;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    xAxis: validateMatrixAxis(value.xAxis, "xAxis"),
    yAxis: validateMatrixAxis(value.yAxis, "yAxis"),
    quadrants: validQuadrants(value.quadrants),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
    nodes: validNodes(value.nodes),
  };
}

export function render({ title, subtext, ...matrix }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutQuadrantBlocks(matrix, measureText, options, localize);
  return { body: React.createElement(QuadrantBlocksBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
