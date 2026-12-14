import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, NODE_ID_PROPERTIES, PERSON_INSTRUCTION, PERSON_SCHEMA, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireObject, settlePeople, validHierarchy, validPerson,
} from "svgdiagram-ai/kit";
import { AvatarTreeBody, layoutAvatarTree } from "./org-chart-top-down-round-avatars-names-below.jsx";

export const id = "org-chart-top-down-round-avatars-names-below";

const LIMITS = Object.freeze({ min: 3, max: 20, levels: 3, maxChildren: [6, 6, 0] });

export const systemInstruction = `Show a compact org chart of round avatars: one lead at the top, the people who report to the lead, and optionally their reports, such as a small company's whole team, a department with its team leads and members, or a club's committee.
List three to twenty people as nodes, each followed by the people who report to them, starting with the lead. Give every node a short unique id (such as ceo, cto, eng-1) and, except the lead, the id of the person they report to as parent. The chart has at most three levels (the lead, their direct reports, and their reports), and nobody has more than six direct reports. Keep node ids and supplied parent ids to 1–24 characters, roles to 1–36 characters, and supplied names to 1–28 characters. Every node needs a role and either a supplied name or a role icon. Named and unnamed people may appear together. Omit the root parent; never supply empty text or null. Never invent names or photographs.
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
      items: { ...PERSON_SCHEMA, properties: { ...NODE_ID_PROPERTIES, ...PERSON_SCHEMA.properties }, required: ["id", ...PERSON_SCHEMA.required] },
    },
  },
  required: ["nodes"],
};

export const options = {
  ...Object.fromEntries(["colors", "palette", "typography", "iconSize", "iconPaint", "iconShell", "spacing", "finish"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  const nodes = validHierarchy(value.nodes, { ...LIMITS, noun: "people", validNode: validPerson });
  return { ...presentationText(value), nodes: settlePeople(nodes) };
}

export function render({ title, subtext, nodes }, { measureText, options }) {
  const layout = layoutAvatarTree(nodes, measureText, options);
  return {
    body: React.createElement(AvatarTreeBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
