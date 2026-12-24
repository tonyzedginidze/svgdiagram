import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireKnownFields, scheduleTasksSchema, validateScheduleTasks,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./gantt-fortnight-fold.jsx";

export const id = "gantt-fortnight-fold";
export const systemInstruction = `Draw two stacked weekly strips on one continuous fourteen-day task plan. Use for a production sprint, publishing plan, or service rollout that fits two weeks. Give one to six tasks, each with a distinct label of 1–26 characters and integer start and end days from 1 to 14. Both endpoints are inclusive and end is at or after start. Keep supplied task order. Never invent dates or shift work to fill a week. ${presentationInstruction("that names the schedule")}`;
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, tasks: scheduleTasksSchema(14) },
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
