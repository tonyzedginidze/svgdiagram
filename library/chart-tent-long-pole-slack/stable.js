import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { TentPolesBody, layoutTentPoles } from "./chart-tent-long-pole-slack.jsx";

export const id = "chart-tent-long-pole-slack";

const LIMITS = Object.freeze({ min: 3, max: 7, label: 20, unit: 16, duration: 1e6 });

export const systemInstruction = `Show the long pole in the tent: a ridge tent cut open along its near side, with each parallel workstream as a pole under the ridge, its height to scale of its duration. The longest pole holds the ridge up, so the tent is as tall as the longest workstream, and the gap between every other pole and the ridge is its slack. Use for which workstream sets the finish of parallel work and how much slack the others have: release tracks, migration workstreams, launch preparations, audit streams.
Give tasks, ${LIMITS.min} to ${LIMITS.max} workstreams that run in parallel from the same start, in the order to show, each with label (1 to ${LIMITS.label} characters) and duration, its supplied length (more than zero); unit, the plural unit of the durations (1 to ${LIMITS.unit} characters, such as days or weeks); and slackLabel, the word for the time a workstream could slip without moving the finish (1 to ${LIMITS.unit} characters, such as Slack or Float). Use only supplied durations; never invent or estimate them. Slack is derived as the longest duration minus each task's.
${presentationInstruction("that names the workstream setting the finish")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    tasks: {
      type: "array",
      minItems: LIMITS.min,
      maxItems: LIMITS.max,
      description: "Parallel workstreams from the same start, in the order to show.",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          label: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Workstream name." },
          duration: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.duration, description: "Supplied duration." },
        },
        required: ["label", "duration"],
      },
    },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural unit of the durations." },
    slackLabel: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Word for the time a workstream could slip without moving the finish." },
  },
  required: ["tasks", "unit", "slackLabel"],
};

export const options = {
  accent: { type: "color", label: "Long pole", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const tasks = requireList(value.tasks, "tasks", { min: LIMITS.min, max: LIMITS.max, noun: "tasks" }).map((task, index) => {
    const field = `tasks[${index}]`;
    requireKnownFields(requireObject(task, field), field, responseSchema.properties.tasks.items.properties);
    const duration = requiredNumber(task.duration, `${field}.duration`, { min: 0, max: LIMITS.duration });
    if (duration <= 0) throw new TypeError(`${field}.duration must be more than zero`);
    return { label: requiredText(task.label, `${field}.label`, { max: LIMITS.label }), duration };
  });
  requireDistinctText(tasks.map((task) => task.label), "tasks labels");
  return {
    ...presentationText(value), tasks,
    unit: requiredText(value.unit, "unit", { max: LIMITS.unit }),
    slackLabel: requiredText(value.slackLabel, "slackLabel", { max: LIMITS.unit }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTentPoles(parameters, measureText, options, localize);
  return { body: React.createElement(TentPolesBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
