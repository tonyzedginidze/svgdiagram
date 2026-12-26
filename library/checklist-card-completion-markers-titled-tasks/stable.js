import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, labelComparisonKey, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { ChecklistBody, layoutChecklist } from "./checklist-card-completion-markers-titled-tasks.jsx";
export const id = "checklist-card-completion-markers-titled-tasks";
const LIMITS = Object.freeze({ title: 48, description: 100, section: 28 });
export const systemInstruction = `Show three to ten supplied tasks to check or confirm in their original order. Each distinct title is 1 to 48 characters. Each checked boolean states whether completion has been confirmed: true only for an explicitly confirmed task, false for a task still to check. Never infer confirmation or mark every task complete merely because it is a checklist. An independently optional description of 1 to 100 characters retains supplied checking details. Optional section names of 1 to 28 characters apply to every task or none; use at most three distinct contiguous supplied sections without sorting, inventing or regrouping tasks. Omit unspecified optional fields. Never invent dates, obligations or source claims. ${presentationInstruction("that names the checklist")}`;
export const responseSchema = { type: "object", properties: { ...STABLE_RESPONSE_PROPERTIES, tasks: { type: "array", minItems: 3, maxItems: 10, items: { type: "object", properties: { title: { type: "string", minLength: 1, maxLength: LIMITS.title }, checked: { type: "boolean" }, description: { type: "string", minLength: 1, maxLength: LIMITS.description }, section: { type: "string", minLength: 1, maxLength: LIMITS.section } }, required: ["title", "checked"] } } }, required: ["tasks"] };
export const options = Object.fromEntries(Object.entries({ ...DESIGN_STYLE_OPTIONS, ...LINE_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } }).filter(([name]) => !["colors", "palette"].includes(name)));
export function validate(value) {
  requireObject(value, "parameters"); requireList(value.tasks, "tasks", { min: 3, max: 10, noun: "tasks" });
  const names = new Set();
  const tasks = Array.from(value.tasks, (item, index) => {
    const field = `tasks[${index}]`; requireObject(item, field);
    const title = requiredText(item.title, `${field}.title`, { max: LIMITS.title });
    const titleKey = labelComparisonKey(title);
    if (names.has(titleKey)) throw new TypeError(`${field}.title repeats a task`);
    names.add(titleKey);
    if (typeof item.checked !== "boolean") throw new TypeError(`${field}.checked must state confirmed completion as a boolean`);
    const result = { title, checked: item.checked };
    for (const key of ["description", "section"]) { const text = optionalText(item[key], `${field}.${key}`, { max: LIMITS[key] }); if (text !== undefined) result[key] = text; }
    return result;
  });
  requireAllOrNone(tasks, "section", "Supply a section for every task or omit every section");
  const sections = new Set(); let previous;
  for (const item of tasks) if (item.section !== undefined && item.section !== previous) {
    const key = labelComparisonKey(item.section); if (sections.has(key)) throw new TypeError("Section names must be distinct and each section's tasks contiguous"); sections.add(key); previous = item.section;
  }
  if (sections.size > 3) throw new TypeError("Use at most three supplied sections");
  return { ...presentationText(value), tasks };
}
export function render({ title, subtext, tasks }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutChecklist(tasks, measureText, options, localize);
  return { body: React.createElement(ChecklistBody, { tasks, layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
