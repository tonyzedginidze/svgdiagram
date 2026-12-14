import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, NODE_ID_PROPERTIES, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireObject, requiredText,
  validHierarchy,
} from "svgdiagram-ai/kit";
import { TaxonomyBody, layoutTaxonomy } from "./tree-left-right-curved-links-leaf-pills.jsx";

export const id = "tree-left-right-curved-links-leaf-pills";

const LIMITS = Object.freeze({ min: 4, max: 30, levels: 4, maxChildren: [6, 8, 8, 0], minBranches: 2, label: 32 });

export const systemInstruction = `Show a taxonomy tree that reads left to right: one root topic, the categories it divides into, optionally subcategories, and the specific items as leaves, such as a classification of animals, a product catalog, the parts of a skill set, a content taxonomy, or the kinds of cloud services.
List four to thirty nodes, each followed by its own children, starting with the root. Give every node a unique id of at most 24 characters (such as root, mammals, cat) and a label of one to four words and at most 32 characters. Except for the root, supply its parent id, also at most 24 characters. The root has two to six immediate branches, and each may be a terminal item or divide into narrower concepts. Other nodes have at most eight children; the tree has at most four levels. Nodes with children are category cards; nodes without children are leaf pills, including terminal root branches. Do not invent descendants just to fill a level. Never invent quantities, dates, prices, or durations; include them only when supplied. Use the request's items and your own knowledge to make the categories specific and complete.
${presentationInstruction("that names the taxonomy")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    nodes: {
      type: "array",
      minItems: LIMITS.min,
      maxItems: LIMITS.max,
      items: { type: "object", properties: { ...NODE_ID_PROPERTIES, label: { type: "string", minLength: 1, maxLength: LIMITS.label } }, required: ["id", "label"] },
    },
  },
  required: ["nodes"],
};

const CARD_OPTIONS = Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !name.startsWith("icon")));
export const options = { ...CARD_OPTIONS, ...LINE_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };

function validNode(node, field) {
  return { label: requiredText(node.label, `${field}.label`, { max: LIMITS.label }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  const nodes = validHierarchy(value.nodes, { ...LIMITS, noun: "nodes", validNode });
  const root = nodes.find((node) => node.parent === undefined);
  const branches = nodes.filter((node) => node.parent === root.id).length;
  if (branches < LIMITS.minBranches) throw new TypeError(`nodes: the root needs ${LIMITS.minBranches}–${LIMITS.maxChildren[0]} immediate branches; found ${branches}`);
  return { ...presentationText(value), nodes };
}

export function render({ title, subtext, nodes }, { measureText, options }) {
  const layout = layoutTaxonomy(nodes, measureText, options);
  return {
    body: React.createElement(TaxonomyBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
