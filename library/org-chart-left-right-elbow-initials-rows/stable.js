import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, NODE_ID_PROPERTIES, PERSON_INSTRUCTION, PERSON_SCHEMA, PERSON_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireObject, settlePeople, validHierarchy, validPerson,
} from "svgdiagram-ai/kit";
import { OrgChartBody, layoutOrgChart } from "./org-chart-left-right-elbow-initials-rows.jsx";

export const id = "org-chart-left-right-elbow-initials-rows";

const LIMITS = Object.freeze({ min: 3, max: 20, levels: 4, maxChildren: [6, 6, 6, 0] });

export const systemInstruction = `Show an org chart that reads left to right: one lead on the left, the people who report to the lead in the next column, and up to two further levels of reports, such as a company's leadership and team leads, a department down to individual contributors, or an agency's account teams.
List three to twenty people as nodes, each followed by the people who report to them, starting with the lead. Give every node a short unique id (such as ceo, cto, eng-1) and, except the lead, the id of the person they report to as parent. The chart has at most four levels, and nobody has more than six direct reports.
${PERSON_INSTRUCTION}
${presentationInstruction("that names the team or company")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    nodes: {
      type: "array",
      minItems: LIMITS.min,
      maxItems: LIMITS.max,
      items: { ...PERSON_SCHEMA, properties: { ...NODE_ID_PROPERTIES, ...PERSON_SCHEMA.properties }, required: ["id", "role"] },
    },
  },
  required: ["nodes"],
};

export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => name !== "iconShape")),
  ...LINE_STYLE_OPTIONS,
  avatarShape: { ...PERSON_STYLE_OPTIONS.avatarShape, label: "People avatars" },
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  const nodes = validHierarchy(value.nodes, { ...LIMITS, noun: "people", validNode: validPerson });
  return { ...presentationText(value), nodes: settlePeople(nodes) };
}

export function render({ title, subtext, nodes }, { measureText, options }) {
  const layout = layoutOrgChart(nodes, measureText, options);
  return {
    body: React.createElement(OrgChartBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
