import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireKnownFields, scheduleTasksSchema, validateScheduleTasks,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./gantt-season-wheel.jsx";

export const id = "gantt-season-wheel";
export const systemInstruction = `Draw each task as a span on its own January–December ring. Use for seasonal operations, grounds maintenance, or an annual communications plan. Give one to six tasks, each with a distinct label of 1–26 characters and integer start and end months from 1 to 12. Both endpoints are inclusive in the same calendar year and end is at or after start. Keep supplied task order. Never invent months or make a task wrap into the next year. ${presentationInstruction("that names the schedule")}`;
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, tasks: scheduleTasksSchema(12) },
  required: ["tasks"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  return { ...presentationText(value), tasks: validateScheduleTasks(value.tasks, responseSchema.properties.tasks) };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(parameters, measureText, options, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
