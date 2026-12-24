import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList,
  requireObject, requirePeriodSpan, requiredExactText, requiredNumber, requiredText, sumAmounts, validPeriods,
} from "svgdiagram-ai/kit";
import { GanttLoadBody, layoutGanttLoad, periodShares } from "./roadmap-gantt-shared-axis-load-histogram.jsx";

export const id = "roadmap-gantt-shared-axis-load-histogram";

const LIMITS = Object.freeze({
  periods: { min: 3, max: 8 }, period: 12, tasks: { min: 2, max: 6 }, label: 28,
  itemLabel: 20, valueLabel: 24, unit: 16, capacityLabel: 16, aboveLabel: 20,
});

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const amount = { type: "number", minimum: 0 };
const taskProperties = {
  label: text(LIMITS.label),
  start: text(LIMITS.period),
  end: text(LIMITS.period),
  values: { type: "array", minItems: 1, maxItems: LIMITS.periods.max, items: amount },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    itemLabel: text(LIMITS.itemLabel),
    valueLabel: text(LIMITS.valueLabel),
    unit: text(LIMITS.unit),
    capacity: amount,
    capacityLabel: text(LIMITS.capacityLabel),
    aboveLabel: text(LIMITS.aboveLabel),
    periods: { type: "array", minItems: LIMITS.periods.min, maxItems: LIMITS.periods.max, items: text(LIMITS.period) },
    tasks: {
      type: "array", minItems: LIMITS.tasks.min, maxItems: LIMITS.tasks.max,
      items: { type: "object", additionalProperties: false, properties: taskProperties, required: Object.keys(taskProperties) },
    },
  },
  required: ["itemLabel", "valueLabel", "unit", "capacity", "capacityLabel", "aboveLabel", "periods", "tasks"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

export const systemInstruction = `Show a Gantt schedule stacked directly above a resource-load histogram on one shared axis of equal-width periods, such as a team's weekly effort across a campaign launch, a crew's daily hours across a site fit-out, an agency's monthly billable days across client projects, or a support desk's shift hours across a migration. Give three to eight periods: distinct short labels of one kind (weeks, months, quarters or days) up to 12 characters, in order and without gaps. Give two to six tasks in schedule order; each has a label up to 28 characters, a start and end written exactly as one of the periods (both inclusive), and values: one nonnegative load amount for every period from start to end, in period order, so values has exactly as many entries as the task covers. Every amount uses one common unit (up to 16 characters, such as person-days or hours) and applies throughout its whole period; the histogram adds the amounts of every task active in a period. Give capacity, the supplied available amount per period in the same unit, with capacityLabel up to 16 characters naming it (such as Team capacity), aboveLabel up to 20 characters naming a period whose load exceeds it (such as Over capacity), itemLabel up to 20 characters heading the task column (such as Workstream) and valueLabel up to 24 characters heading the load histogram (such as Weekly load). Take every period, amount and capacity from the request; never invent or stretch them. Over-capacity periods are derived, not a judgement of feasibility or performance. ${presentationInstruction("that names the schedule and its resource")}`;

function validTask(task, index, periods) {
  const field = `tasks[${index}]`;
  requireObject(task, field);
  requireKnownFields(task, field, taskProperties);
  const valid = {
    label: requiredText(task.label, `${field}.label`, { max: LIMITS.label }),
    start: requiredExactText(task.start, `${field}.start`, { max: LIMITS.period }),
    end: requiredExactText(task.end, `${field}.end`, { max: LIMITS.period }),
  };
  requirePeriodSpan(periods, valid, field);
  const covered = periods.indexOf(valid.end) - periods.indexOf(valid.start) + 1;
  requireList(task.values, `${field}.values`, { min: covered, max: covered, noun: "per-period amounts, one for each covered period" });
  return { ...valid, values: task.values.map((value, period) => requiredNumber(value, `${field}.values[${period}]`, { min: 0 })) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const periods = validPeriods(value.periods, { ...LIMITS.periods, maxLength: LIMITS.period });
  requireList(value.tasks, "tasks", { ...LIMITS.tasks, noun: "tasks" });
  const tasks = value.tasks.map((task, index) => validTask(task, index, periods));
  periodShares(periods, tasks).forEach((shares, period) => {
    if (shares.length) requiredNumber(sumAmounts(shares.map((share) => share.value)), `load in ${periods[period]}`, { min: 0 });
  });
  return {
    ...presentationText(value),
    itemLabel: requiredText(value.itemLabel, "itemLabel", { max: LIMITS.itemLabel }),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    unit: requiredText(value.unit, "unit", { max: LIMITS.unit }),
    capacity: requiredNumber(value.capacity, "capacity", { min: 0 }),
    capacityLabel: requiredText(value.capacityLabel, "capacityLabel", { max: LIMITS.capacityLabel }),
    aboveLabel: requiredText(value.aboveLabel, "aboveLabel", { max: LIMITS.aboveLabel }),
    periods,
    tasks,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutGanttLoad(parameters, measureText, localize);
  return {
    body: React.createElement(GanttLoadBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
