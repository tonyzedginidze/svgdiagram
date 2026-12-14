import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, PERSON_INSTRUCTION, PERSON_SCHEMA, PERSON_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireList, requireObject,
  requiredIcon, requiredText, settlePeople, validPerson,
} from "svgdiagram-ai/kit";
import { DepartmentsBody, layoutDepartments } from "./org-chart-leader-department-panels-member-rows.jsx";

export const id = "org-chart-leader-department-panels-member-rows";

const LIMITS = Object.freeze({ departments: [2, 5], members: [2, 20], perDepartment: [1, 6], departmentName: 28 });

export const systemInstruction = `Show an org chart as one leader over a row of departments or teams, each listing its members, such as a company's departments under the CEO, a studio's disciplines under its director, or a school's faculties under its principal.
Give the leader, two to five departments, and two to twenty members. Give each department a short name (such as Engineering or Customer Success) and one Tabler icon id for it (such as tabler:code, tabler:palette, tabler:speakerphone, tabler:headset, tabler:coin, tabler:users-group). List the members department by department, each naming its department exactly as written, with one to six members per department preserving the supplied order. Member rows show team membership and do not imply reporting relationships between members. Department names contain 1–28 characters; person names contain 1–28 and roles 1–36. Never invent counts, dates or personal names.
${PERSON_INSTRUCTION}
${presentationInstruction("that names the team or company")}`;

const departmentName = { type: "string", minLength: 1, maxLength: LIMITS.departmentName };

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    leader: PERSON_SCHEMA,
    departments: {
      type: "array",
      minItems: LIMITS.departments[0],
      maxItems: LIMITS.departments[1],
      items: { type: "object", properties: { name: departmentName, icon: { type: "string", minLength: 1, maxLength: 64 } }, required: ["name", "icon"] },
    },
    members: {
      type: "array",
      minItems: LIMITS.members[0],
      maxItems: LIMITS.members[1],
      items: { ...PERSON_SCHEMA, properties: { department: departmentName, ...PERSON_SCHEMA.properties }, required: ["department", "role"] },
    },
  },
  required: ["leader", "departments", "members"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  avatarShape: { ...PERSON_STYLE_OPTIONS.avatarShape, label: "People avatars" },
  accent: { type: "color", label: "Accent", optional: true },
};

function validDepartments(departments) {
  requireList(departments, "departments", { min: LIMITS.departments[0], max: LIMITS.departments[1], noun: "departments" });
  const valid = departments.map((department, index) => {
    const field = `departments[${index}]`;
    requireObject(department, field);
    return { name: requiredText(department.name, `${field}.name`, { max: LIMITS.departmentName }), icon: requiredIcon(department.icon, `${field}.icon`) };
  });
  if (new Set(valid.map((department) => department.name)).size !== valid.length) throw new TypeError("departments: give every department its own name");
  return valid;
}

function validMember(member, index, names) {
  const field = `members[${index}]`;
  requireObject(member, field);
  const department = requiredText(member.department, `${field}.department`, { max: LIMITS.departmentName });
  if (!names.includes(department)) throw new TypeError(`${field}.department must be one of the department names: ${names.join(", ")}`);
  return { department, ...validPerson(member, field) };
}

export function validate(value) {
  requireObject(value, "parameters");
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

export function render({ title, subtext, leader, departments, members }, { measureText, options }) {
  const layout = layoutDepartments({ leader, departments, members }, measureText, options);
  return {
    body: React.createElement(DepartmentsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
