import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, PERSON_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireAllOrNone, requireChoice,
  requireDistinctText, requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { CODE_IDS, RaciBody, layoutRaci } from "./table-raci-tasks-roles-assignment-codes.jsx";

export const id = "table-raci-tasks-roles-assignment-codes";

const LIMITS = Object.freeze({
  roles: { min: 3, max: 8 }, roleName: 24,
  tasks: { min: 2, max: 12 }, taskTitle: 40, group: 24, groups: { min: 2, max: 4 }, itemLabel: 20,
});

export const systemInstruction = `Show a RACI responsibility matrix: tasks as rows, roles as columns, and one responsibility code in every cell, with per-role totals of accountable and responsible assignments. It suits project launches, process ownership, governance, onboarding, procurement and any plan that assigns who does, owns, advises on and hears about each piece of work.
Give itemLabel, the heading over the task column in the request's terms, at most ${LIMITS.itemLabel} characters (such as Deliverable or Activity).
Give ${LIMITS.roles.min}–${LIMITS.roles.max} roles in the order the request gives them, each with a distinct name of at most ${LIMITS.roleName} characters (a team, function or person, in the request's own wording when it fits) and an optional icon for every role or for none: a Tabler icon that fits (such as tabler:code or tabler:speakerphone), or the thesvg-color logo for a named company or product; without icons, the role's initials are shown.
Give ${LIMITS.tasks.min}–${LIMITS.tasks.max} tasks in their supplied order, each with a title of at most ${LIMITS.taskTitle} characters, an optional group of at most ${LIMITS.group} characters naming its phase or area for every task or for none, given only when the request sorts its tasks into phases, stages or areas (${LIMITS.groups.min}–${LIMITS.groups.max} distinct groups, each group's tasks consecutive), and assignments: exactly one code per role, in the roles' order. Codes are R (responsible: does the work), A (accountable: owns the outcome), RA (both), C (consulted: gives input), I (informed: kept up to date) and - (not involved).
Every task needs exactly one accountable role (A or RA) and at least one responsible role (R or RA). Use only assignments the request supplies or clearly implies: give - to a role the request leaves out of a task and I only to a role it says is kept informed; never invent ownership, and never repair unknown or conflicting ownership by guessing. ${presentationInstruction("that names the plan or process")}`;

const ROLE_PROPERTIES = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.roleName },
  icon: { type: "string" },
};
const TASK_PROPERTIES = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.taskTitle },
  group: { type: "string", minLength: 1, maxLength: LIMITS.group },
  assignments: { type: "array", minItems: LIMITS.roles.min, maxItems: LIMITS.roles.max, items: { type: "string", enum: CODE_IDS } },
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    itemLabel: { type: "string", minLength: 1, maxLength: LIMITS.itemLabel },
    roles: {
      type: "array", minItems: LIMITS.roles.min, maxItems: LIMITS.roles.max,
      items: { type: "object", properties: ROLE_PROPERTIES, required: ["name"], additionalProperties: false },
    },
    tasks: {
      type: "array", minItems: LIMITS.tasks.min, maxItems: LIMITS.tasks.max,
      items: { type: "object", properties: TASK_PROPERTIES, required: ["title", "assignments"], additionalProperties: false },
    },
  },
  required: ["itemLabel", "roles", "tasks"],
};

export const options = {
  ...Object.fromEntries(["cardShape", "borderWeight", "shadow", "typography", "spacing", "iconShell", "finish"]
    .map((name) => [name, DESIGN_STYLE_OPTIONS[name]])),
  ...PERSON_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validRole(role, index) {
  const field = `roles[${index}]`;
  requireKnownFields(role, field, ROLE_PROPERTIES);
  const name = requiredText(role.name, `${field}.name`, { max: LIMITS.roleName });
  return { name, ...(role.icon !== undefined && { icon: requiredIcon(role.icon, `${field}.icon`) }) };
}

function validTask(task, index, roleCount) {
  const field = `tasks[${index}]`;
  requireKnownFields(task, field, TASK_PROPERTIES);
  const title = requiredText(task.title, `${field}.title`, { max: LIMITS.taskTitle });
  const group = task.group === undefined ? undefined : requiredText(task.group, `${field}.group`, { max: LIMITS.group });
  requireList(task.assignments, `${field}.assignments`, { min: roleCount, max: roleCount, noun: "codes, one per role" });
  const assignments = task.assignments.map((code, roleIndex) => requireChoice(code, `${field}.assignments[${roleIndex}]`, CODE_IDS));
  const accountable = assignments.filter((code) => code.includes("A")).length;
  if (accountable !== 1) throw new TypeError(`${field} needs exactly one accountable role (A or RA); it has ${accountable}`);
  if (!assignments.some((code) => code.includes("R"))) throw new TypeError(`${field} needs at least one responsible role (R or RA)`);
  return { title, ...(group !== undefined && { group }), assignments };
}

function requireConsecutiveGroups(tasks) {
  const groups = [];
  tasks.forEach((task, index) => {
    if (task.group === tasks[index - 1]?.group) return;
    if (groups.includes(task.group)) throw new TypeError(`Tasks of group "${task.group}" must be consecutive`);
    groups.push(task.group);
  });
  if (groups.length < LIMITS.groups.min || groups.length > LIMITS.groups.max) {
    throw new TypeError(`Groups must number ${LIMITS.groups.min}–${LIMITS.groups.max}; there are ${groups.length}`);
  }
  requireDistinctText(groups, "tasks[].group");
}

export function validate(v) {
  requireObject(v, "parameters");
  const itemLabel = requiredText(v.itemLabel, "itemLabel", { max: LIMITS.itemLabel });
  requireList(v.roles, "roles", { min: LIMITS.roles.min, max: LIMITS.roles.max, noun: "roles" });
  const roles = v.roles.map(validRole);
  requireDistinctText(roles.map((role) => role.name), "roles[].name");
  requireAllOrNone(roles, "icon", "Give an icon for every role or for none");
  requireList(v.tasks, "tasks", { min: LIMITS.tasks.min, max: LIMITS.tasks.max, noun: "tasks" });
  const tasks = v.tasks.map((task, index) => validTask(task, index, roles.length));
  requireAllOrNone(tasks, "group", "Give a group for every task or for none");
  if (tasks[0].group !== undefined) requireConsecutiveGroups(tasks);
  return { ...presentationText(v), itemLabel, roles, tasks };
}

export function render({ title, subtext, ...v }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRaci(v, measureText, options, localize);
  return {
    body: React.createElement(RaciBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
