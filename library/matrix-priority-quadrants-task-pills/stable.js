import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, labelComparisonKey, presentationInstruction, presentationText, requireChoice, requireList, requireObject, requiredIcon, requiredText } from "svgdiagram-ai/kit";
import { PriorityMatrixBody, QUADRANT_POSITIONS, layoutPriorityMatrix } from "./matrix-priority-quadrants-task-pills.jsx";

export const id = "matrix-priority-quadrants-task-pills";
export const systemInstruction = `Show tasks classified by two supplied binary priority criteria, such as urgent versus not urgent and important versus not important. Preserve the request's classifications. Never infer urgency, importance or quadrant membership from a task name. This is a categorical task matrix, not a continuous coordinate plot, SWOT narrative or arbitrary four-part list.
Give two column labels in left-to-right order and two row labels in top-to-bottom order, each 1–20 characters and distinct within its pair. Give exactly four quadrants, one for each position top-left, top-right, bottom-left and bottom-right. Each has a distinct title of 1–24 characters and an icon. Give tasks as a flat list of unique titles of 1–32 characters and an exact quadrant position. Preserve supplied order within each quadrant. There may be zero to eight tasks in each quadrant and zero to 32 total. Keep empty quadrants empty; counts are computed from tasks. Never invent tasks to fill a bucket. An empty board is allowed when explicitly requested. Examples may be created only when requested, with their classifications clearly part of those examples. ${presentationInstruction("that names the task priority matrix")}`;
const textSchema = maxLength => ({ type: "string", minLength: 1, maxLength });
export const responseSchema = {
  type: "object", properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    columns: { type: "array", minItems: 2, maxItems: 2, items: textSchema(20) },
    rows: { type: "array", minItems: 2, maxItems: 2, items: textSchema(20) },
    quadrants: { type: "array", minItems: 4, maxItems: 4, items: { type: "object", properties: {
      position: { type: "string", enum: QUADRANT_POSITIONS }, title: textSchema(24), icon: textSchema(64),
    }, required: ["position", "title", "icon"] } },
    tasks: { type: "array", minItems: 0, maxItems: 32, items: { type: "object", properties: {
      title: textSchema(32), quadrant: { type: "string", enum: QUADRANT_POSITIONS },
    }, required: ["title", "quadrant"] } },
  }, required: ["columns", "rows", "quadrants", "tasks"],
};
export const options = { ...DESIGN_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };
function distinct(values, field) {
  if (new Set(values.map(labelComparisonKey)).size !== values.length) throw new TypeError(`${field} must be distinct`);
}
function labels(values, field) {
  requireList(values, field, { min: 2, max: 2, noun: "labels" });
  const result = values.map((value, index) => requiredText(value, `${field}[${index}]`, { max: 20 }));
  distinct(result, field);
  return result;
}
export function validate(value) {
  requireObject(value, "parameters");
  const columns = labels(value.columns, "columns"), rows = labels(value.rows, "rows");
  requireList(value.quadrants, "quadrants", { min: 4, max: 4, noun: "quadrants" });
  requireList(value.tasks, "tasks", { min: 0, max: 32, noun: "tasks" });
  const quadrants = value.quadrants.map((quadrant, index) => {
    const field = `quadrants[${index}]`;
    requireObject(quadrant, field);
    return { position: requireChoice(quadrant.position, `${field}.position`, QUADRANT_POSITIONS), title: requiredText(quadrant.title, `${field}.title`, { max: 24 }), icon: requiredIcon(quadrant.icon, `${field}.icon`) };
  });
  if (new Set(quadrants.map(quadrant => quadrant.position)).size !== quadrants.length) throw new TypeError("Quadrant positions must be distinct");
  distinct(quadrants.map(quadrant => quadrant.title), "Quadrant titles");
  const tasks = value.tasks.map((task, index) => {
    const field = `tasks[${index}]`;
    requireObject(task, field);
    return { title: requiredText(task.title, `${field}.title`, { max: 32 }), quadrant: requireChoice(task.quadrant, `${field}.quadrant`, QUADRANT_POSITIONS) };
  });
  distinct(tasks.map(task => task.title), "Task titles");
  for (const position of QUADRANT_POSITIONS) if (tasks.filter(task => task.quadrant === position).length > 8) throw new TypeError(`tasks must give ${position} at most eight tasks`);
  return { ...presentationText(value), columns, rows, quadrants: QUADRANT_POSITIONS.map(position => quadrants.find(quadrant => quadrant.position === position)), tasks };
}
export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPriorityMatrix(parameters, measureText, options, localize);
  return { body: React.createElement(PriorityMatrixBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
