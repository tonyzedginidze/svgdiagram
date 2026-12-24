import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireKnownFields, scheduleTasksSchema, validateScheduleTasks,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./gantt-cutoff-flags.jsx";

export const id = "gantt-cutoff-flags";
export const systemInstruction = `Draw dated task bars with a flag at each individual due day. Use for a release plan, venue setup, or an event schedule. Give one to six tasks, each with a distinct label of 1–26 characters and integer start, end, and target days from 1 to 12. Start and end are inclusive scheduled work days, with end at or after start. Target is the supplied due day and can fall before, on, or after the scheduled finish. Preserve the task order and supplied labels. Never invent or infer dates. ${presentationInstruction("that names the schedule")}`;
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, tasks: scheduleTasksSchema(12, { deadline: true }) },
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
