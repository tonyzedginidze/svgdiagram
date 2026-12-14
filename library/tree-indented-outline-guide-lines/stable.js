import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, NODE_ID_PROPERTIES, STABLE_RESPONSE_PROPERTIES,
  optionalText, presentationInstruction, presentationText, requireObject, requiredText,
  validHierarchy,
} from "svgdiagram-ai/kit";
import { TreeOutlineBody, layoutTreeOutline } from "./tree-indented-outline-guide-lines.jsx";

export const id = "tree-indented-outline-guide-lines";

const LIMITS = Object.freeze({
  min: 3,
  max: 16,
  levels: 4,
  maxChildren: [8, 6, 4, 0],
  minBranches: 2,
  label: 36,
  description: 72,
});

export const systemInstruction = `Show a compact depth-first hierarchy outline of topics, systems, specifications, or documents: one root, two to eight main branches, and optionally sub-branches down to four levels.
List three to sixteen nodes in depth-first order, each node followed by its own children, starting with the root. Give every node a unique id of at most 24 characters (such as root, frontend, auth-service) and a label of 1–36 characters. Optionally supply a description of at most 72 characters providing secondary details. Except for the root, supply its parent id, also at most 24 characters. The root has two to eight immediate branches. Second-level nodes have at most six children, third-level nodes have at most four, and fourth-level nodes have none. Preserve every supplied parent relationship and the supplied order of siblings. Do not invent items just to fill a level. Never invent quantities, dates, prices, or durations; include them only when supplied. Do not make reporting or team claims.
${presentationInstruction("that names the hierarchy outline")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    nodes: {
      type: "array",
      minItems: LIMITS.min,
      maxItems: LIMITS.max,
      items: {
        type: "object",
        properties: {
          ...NODE_ID_PROPERTIES,
          label: { type: "string", minLength: 1, maxLength: LIMITS.label },
          description: { type: "string", minLength: 1, maxLength: LIMITS.description },
        },
        required: ["id", "label"],
      },
    },
  },
  required: ["nodes"],
};

const CARD_OPTIONS = Object.fromEntries(
  Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !name.startsWith("icon") && name !== "alignment")
);
export const options = {
  ...CARD_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validNode(node, field) {
  const description = optionalText(node.description, `${field}.description`, { max: LIMITS.description });
  return {
    label: requiredText(node.label, `${field}.label`, { max: LIMITS.label }),
    ...(description !== undefined && { description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  const nodes = validHierarchy(value.nodes, { ...LIMITS, noun: "nodes", validNode });
  const root = nodes.find((node) => node.parent === undefined);
  const branches = nodes.filter((node) => node.parent === root.id).length;
  if (branches < LIMITS.minBranches) {
    throw new TypeError(`nodes: the root needs ${LIMITS.minBranches}–${LIMITS.maxChildren[0]} immediate branches; found ${branches}`);
  }
  return { ...presentationText(value), nodes };
}

export function render({ title, subtext, nodes }, { measureText, options }) {
  const layout = layoutTreeOutline(nodes, measureText, options);
  return {
    body: React.createElement(TreeOutlineBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
