import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, PERSON_INSTRUCTION, PERSON_SCHEMA, PERSON_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText,
  requireKnownFields, requireList, requireObject, requiredText, settlePeople, validPerson,
} from "svgdiagram-ai/kit";
import { RadialOrgBody, layoutRadialOrg } from "./org-chart-radial-department-arcs-member-ring.jsx";

export const id = "org-chart-radial-department-arcs-member-ring";

const LIMITS = Object.freeze({ departments: [2, 6], members: [3, 16], perDepartment: [1, 6], departmentName: 24 });

export const systemInstruction = `Show an org chart as concentric rings: one leader at the center, a ring of departments or teams around them, and an outer ring of every member placed in their department's arc, so each department's arc is exactly as wide as its share of the members. Suits a company's departments under its CEO, a hospital ward's teams under its head nurse, a club's committees under its chair, or a project's workstreams under its lead.
Give the leader, two to six departments, and three to sixteen members. Give each department a short name (such as Engineering or Customer Success). Give each member's department exactly as written, with one to six members per department. The drawing groups members in department order and preserves their supplied order within each department. The rings show team membership and do not imply reporting relationships between members. Department names contain 1–24 characters; person names contain 1–28 and roles 1–36. Never invent counts, dates or personal names.
${PERSON_INSTRUCTION}
${presentationInstruction("that names the team or company")}`;

const departmentName = { type: "string", minLength: 1, maxLength: LIMITS.departmentName };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    leader: { ...PERSON_SCHEMA, additionalProperties: false },
    departments: {
      type: "array",
      minItems: LIMITS.departments[0],
      maxItems: LIMITS.departments[1],
      items: { type: "object", additionalProperties: false, properties: { name: departmentName }, required: ["name"] },
    },
    members: {
      type: "array",
      minItems: LIMITS.members[0],
      maxItems: LIMITS.members[1],
      items: { ...PERSON_SCHEMA, additionalProperties: false, properties: { department: departmentName, ...PERSON_SCHEMA.properties }, required: ["department", "role"] },
    },
  },
  required: ["leader", "departments", "members"],
};

export const options = {
  ...Object.fromEntries(["cardShape", "colors", "palette", "typography", "iconSize", "iconPaint", "iconShell", "spacing", "finish"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])),
  avatarShape: { ...PERSON_STYLE_OPTIONS.avatarShape, label: "People avatars" },
  accent: { type: "color", label: "Accent", optional: true },
};

function validDepartments(departments) {
  requireList(departments, "departments", { min: LIMITS.departments[0], max: LIMITS.departments[1], noun: "departments" });
  const valid = departments.map((department, index) => {
    const field = `departments[${index}]`;
    requireObject(department, field);
    requireKnownFields(department, field, responseSchema.properties.departments.items.properties);
    return { name: requiredText(department.name, `${field}.name`, { max: LIMITS.departmentName }) };
  });
  requireDistinctText(valid.map((department) => department.name), "departments[].name");
  return valid;
}

function validMember(member, index, names) {
  const field = `members[${index}]`;
  requireObject(member, field);
  requireKnownFields(member, field, responseSchema.properties.members.items.properties);
  const department = requiredText(member.department, `${field}.department`, { max: LIMITS.departmentName });
  if (!names.includes(department)) throw new TypeError(`${field}.department must be one of the department names: ${names.join(", ")}`);
  return { department, ...validPerson(member, field) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireKnownFields(value.leader, "leader", PERSON_SCHEMA.properties);
  const departments = validDepartments(value.departments);
  const names = departments.map((department) => department.name);
  requireList(value.members, "members", { min: LIMITS.members[0], max: LIMITS.members[1], noun: "members" });
  const members = value.members.map((member, index) => validMember(member, index, names));
  for (const name of names) {
    const count = members.filter((member) => member.department === name).length;
    const [min, max] = LIMITS.perDepartment;
    if (count < min || count > max) throw new TypeError(`The department ${name} must list ${min}–${max} members; it lists ${count}`);
  }
  const [leader, ...people] = settlePeople([validPerson(requireObject(value.leader, "leader"), "leader"), ...members]);
  return { ...presentationText(value), leader, departments, members: people };
}

export function render({ title, subtext, leader, departments, members }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRadialOrg({ leader, departments, members }, measureText, options, localize);
  return {
    body: React.createElement(RadialOrgBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
