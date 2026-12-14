import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  PERSON_INSTRUCTION,
  PERSON_SCHEMA,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredText,
  settlePeople,
  validPerson,
} from "svgdiagram-ai/kit";
import { DepartmentPortraitsBody, layoutDepartmentPortraits } from "./org-chart-department-portraits.jsx";

export const id = "org-chart-department-portraits";

const LIMITS = Object.freeze({
  departments: [2, 3],
  perDepartment: [1, 3],
  members: [2, 9],
  departmentName: 24,
});

const departmentNameSchema = { type: "string", minLength: 1, maxLength: LIMITS.departmentName };
const departmentProperties = {
  name: departmentNameSchema,
  leader: PERSON_SCHEMA,
};
const memberProperties = {
  department: departmentNameSchema,
  ...PERSON_SCHEMA.properties,
};

export const systemInstruction =
  "Show a three-tier centered org chart of one executive over two to three department managers and their direct reports, " +
  "drawn as sculpted curved-crest portrait cards with circular avatars and bottom department brackets. " +
  `Give leader (the top executive), ${LIMITS.departments[0]}–${LIMITS.departments[1]} departments (each with a distinct name of ` +
  `1–${LIMITS.departmentName} characters and its department leader), and a flat list of members where each member names its ` +
  `department exactly as written (${LIMITS.perDepartment[0]}–${LIMITS.perDepartment[1]} direct reports per department, ` +
  `${LIMITS.members[0]}–${LIMITS.members[1]} total). Preserve the supplied order of departments and members. ` +
  "Reporting arrows connect the executive to each department manager and each manager to their direct reports; never invent " +
  "people, counts or reporting lines. " +
  `${PERSON_INSTRUCTION} ` +
  presentationInstruction("that names the organization or leadership structure");

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    leader: {
      ...PERSON_SCHEMA,
      additionalProperties: false,
    },
    departments: {
      type: "array",
      minItems: LIMITS.departments[0],
      maxItems: LIMITS.departments[1],
      items: {
        type: "object",
        additionalProperties: false,
        properties: departmentProperties,
        required: ["name", "leader"],
      },
    },
    members: {
      type: "array",
      minItems: LIMITS.members[0],
      maxItems: LIMITS.members[1],
      items: {
        type: "object",
        additionalProperties: false,
        properties: memberProperties,
        required: ["department", "role"],
        anyOf: [{ required: ["name"] }, { required: ["icon"] }],
      },
    },
  },
  required: ["leader", "departments", "members"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

function validDepartment(department, index) {
  const field = `departments[${index}]`;
  requireKnownFields(department, field, departmentProperties);
  const name = requiredText(department.name, `${field}.name`, { max: LIMITS.departmentName });
  requireKnownFields(department.leader, `${field}.leader`, PERSON_SCHEMA.properties);
  const leader = validPerson(requireObject(department.leader, `${field}.leader`), `${field}.leader`);
  return { name, leader };
}

function validMember(member, index, departmentNames) {
  const field = `members[${index}]`;
  requireKnownFields(member, field, memberProperties);
  const department = requiredText(member.department, `${field}.department`, { max: LIMITS.departmentName });
  if (!departmentNames.includes(department)) {
    throw new TypeError(`${field}.department must match one of the department names: ${departmentNames.join(", ")}`);
  }
  return { department, ...validPerson(member, field) };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireKnownFields(value.leader, "leader", PERSON_SCHEMA.properties);
  const rawLeader = validPerson(requireObject(value.leader, "leader"), "leader");
  const rawDepartments = requireList(value.departments, "departments", {
    min: LIMITS.departments[0],
    max: LIMITS.departments[1],
    noun: "departments",
  }).map(validDepartment);
  const departmentNames = rawDepartments.map((dept) => dept.name);
  requireDistinctText(departmentNames, "Department names");
  const rawMembers = requireList(value.members, "members", {
    min: LIMITS.members[0],
    max: LIMITS.members[1],
    noun: "members",
  }).map((member, index) => validMember(member, index, departmentNames));

  for (const name of departmentNames) {
    const count = rawMembers.filter((member) => member.department === name).length;
    const [min, max] = LIMITS.perDepartment;
    if (count < min || count > max) {
      throw new TypeError(`Department "${name}" must have ${min}–${max} direct reports; it has ${count}`);
    }
  }

  const settled = settlePeople([
    rawLeader,
    ...rawDepartments.map((dept) => dept.leader),
    ...rawMembers,
  ]);
  const leader = settled[0];
  const departments = rawDepartments.map((dept, index) => ({
    name: dept.name,
    leader: settled[1 + index],
  }));
  const members = settled.slice(1 + rawDepartments.length);

  return { ...presentationText(value), leader, departments, members };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutDepartmentPortraits(parameters, measureText);
  return {
    body: React.createElement(DepartmentPortraitsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
