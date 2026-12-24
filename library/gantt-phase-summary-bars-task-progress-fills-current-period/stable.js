import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList,
  requireObject, requirePeriodSpan, requiredExactText, requiredNumber, requiredText, validPeriods,
} from "svgdiagram-ai/kit";
import { GanttPhasesBody, layoutGanttPhases, taskPhases } from "./gantt-phase-summary-bars-task-progress-fills-current-period.jsx";

export const id = "gantt-phase-summary-bars-task-progress-fills-current-period";

const LIMITS = Object.freeze({
  periods: { min: 4, max: 12 }, period: 12, tasks: { min: 4, max: 16 }, phases: { min: 2, max: 4 }, phaseTasks: { min: 2, max: 4 },
  group: 24, label: 28, itemLabel: 20, valueLabel: 16, highlightLabel: 16,
});

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const taskProperties = {
  group: text(LIMITS.group),
  label: text(LIMITS.label),
  start: text(LIMITS.period),
  end: text(LIMITS.period),
  value: { type: "number", minimum: 0, maximum: 100 },
};
const highlightProperties = { position: text(LIMITS.period), label: text(LIMITS.highlightLabel) };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    itemLabel: text(LIMITS.itemLabel),
    valueLabel: text(LIMITS.valueLabel),
    periods: { type: "array", minItems: LIMITS.periods.min, maxItems: LIMITS.periods.max, items: text(LIMITS.period) },
    tasks: {
      type: "array", minItems: LIMITS.tasks.min, maxItems: LIMITS.tasks.max,
      items: { type: "object", additionalProperties: false, properties: taskProperties, required: Object.keys(taskProperties) },
    },
    highlight: { type: "object", additionalProperties: false, properties: highlightProperties, required: Object.keys(highlightProperties) },
  },
  required: ["itemLabel", "valueLabel", "periods", "tasks"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

export const systemInstruction = `Show a phased plan as a Gantt chart with progress: tasks grouped under phases on equal-width period columns, such as a product launch by workstream, an office move, a study setup, an event build-up or a system migration. Give four to twelve periods: distinct short labels of one kind (weeks, months, quarters or days) up to 12 characters, in order and without gaps. Give four to sixteen tasks in schedule order; each names its group, the phase it belongs to (up to 24 characters), a label up to 28 characters, a start and end written exactly as one of the periods (both inclusive), and value, its percent complete from 0 to 100. Tasks of one phase are listed together; use two to four phases with two to four tasks each. Each phase's summary bar is derived from its tasks, so never add a task for the phase itself. Give itemLabel up to 20 characters heading the task column (such as Phase and task) and valueLabel up to 16 characters heading the percent column (such as Complete). Give highlight only when the request states the current period: position is that period exactly as written and label up to 16 characters names it (such as Now or Today). Take every period, span and percent from the request; never invent progress. ${presentationInstruction("that names the plan")}`;

function validTask(task, index, periods) {
  const field = `tasks[${index}]`;
  requireObject(task, field);
  requireKnownFields(task, field, taskProperties);
  const valid = {
    group: requiredText(task.group, `${field}.group`, { max: LIMITS.group }),
    label: requiredText(task.label, `${field}.label`, { max: LIMITS.label }),
    start: requiredExactText(task.start, `${field}.start`, { max: LIMITS.period }),
    end: requiredExactText(task.end, `${field}.end`, { max: LIMITS.period }),
  };
  requirePeriodSpan(periods, valid, field);
  return { ...valid, value: requiredNumber(task.value, `${field}.value`, { min: 0, max: 100 }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const periods = validPeriods(value.periods, { ...LIMITS.periods, maxLength: LIMITS.period });
  requireList(value.tasks, "tasks", { ...LIMITS.tasks, noun: "tasks" });
  const tasks = value.tasks.map((task, index) => validTask(task, index, periods));
  const phases = taskPhases(tasks);
  if (new Set(phases.map((phase) => phase.name)).size !== phases.length) throw new TypeError("List the tasks of one group together; a group may not resume after another group");
  if (phases.length < LIMITS.phases.min || phases.length > LIMITS.phases.max) throw new TypeError(`tasks must name ${LIMITS.phases.min} to ${LIMITS.phases.max} groups`);
  phases.forEach((phase) => {
    if (phase.tasks.length < LIMITS.phaseTasks.min || phase.tasks.length > LIMITS.phaseTasks.max) {
      throw new TypeError(`Group ${JSON.stringify(phase.name)} needs ${LIMITS.phaseTasks.min} to ${LIMITS.phaseTasks.max} tasks`);
    }
  });
  let highlight;
  if (value.highlight !== undefined) {
    requireObject(value.highlight, "highlight");
    requireKnownFields(value.highlight, "highlight", highlightProperties);
    const position = requiredExactText(value.highlight.position, "highlight.position", { max: LIMITS.period });
    if (!periods.includes(position)) throw new TypeError(`highlight.position must be exactly one of the periods: ${periods.join(", ")}`);
    highlight = { position, label: requiredText(value.highlight.label, "highlight.label", { max: LIMITS.highlightLabel }) };
  }
  return {
    ...presentationText(value),
    itemLabel: requiredText(value.itemLabel, "itemLabel", { max: LIMITS.itemLabel }),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    periods,
    tasks,
    ...(highlight && { highlight }),
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutGanttPhases(parameters, measureText, localize);
  return { body: React.createElement(GanttPhasesBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
