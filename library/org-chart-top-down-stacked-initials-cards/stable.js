import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, NODE_ID_PROPERTIES, PERSON_INSTRUCTION, PERSON_SCHEMA, PERSON_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireObject,
  settlePeople, validHierarchy, validPerson,
} from "svgdiagram-ai/kit";
import { OrgChartBody, layoutOrgChart } from "./org-chart-top-down-stacked-initials-cards.jsx";

export const id = "org-chart-top-down-stacked-initials-cards";
const LIMITS = Object.freeze({ min: 3, max: 15, levels: 3, maxChildren: [5, 5, 0], minManagers: 2 });

export const systemInstruction = `Show a reporting hierarchy with one leader above a row of managers and each manager's direct reports stacked beside a shared rail. Use for leadership teams, departments and project teams.
List three to fifteen people as nodes. Give each a unique id of 1–24 characters. The root omits parent; every other node gives its manager's id as parent. The leader has two to five direct reports, each with zero to five reports. There are at most three levels. Preserve supplied reporting relationships and sibling list order; input need not put parents first.
${PERSON_INSTRUCTION}
Person names allow 1–28 characters and roles 1–36. Do not invent amounts, dates or headcounts.
${presentationInstruction("that names the team or company")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    nodes: {
      type: "array", minItems: LIMITS.min, maxItems: LIMITS.max,
      items: { ...PERSON_SCHEMA, properties: { ...NODE_ID_PROPERTIES, ...PERSON_SCHEMA.properties }, required: ["id", "role"] },
    },
  },
  required: ["nodes"],
};
const { iconShape, ...personStyles } = DESIGN_STYLE_OPTIONS;
export const options = {
  ...personStyles, ...LINE_STYLE_OPTIONS,
  ...PERSON_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  const nodes = validHierarchy(value.nodes, { ...LIMITS, noun: "people", validNode: validPerson });
  const leader = nodes.find(node => node.parent === undefined);
  const managers = nodes.filter(node => node.parent === leader.id).length;
  if (managers < LIMITS.minManagers) throw new TypeError(`nodes: the leader needs ${LIMITS.minManagers}–${LIMITS.maxChildren[0]} direct reports; found ${managers}`);
  return { ...presentationText(value), nodes: settlePeople(nodes) };
}

export function render({ title, subtext, nodes }, { measureText, options }) {
  const layout = layoutOrgChart(nodes, measureText, options);
  return { body: React.createElement(OrgChartBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
