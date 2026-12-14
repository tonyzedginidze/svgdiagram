import { requireDistinctText, requireKnownFields, requireList, requiredText } from "./parameter-validation.js";
import { requiredNumber } from "./chart-parameters.js";

export function scheduleTasksSchema(maxSlot, { deadline = false } = {}) {
  const slot = { type: "integer", minimum: 1, maximum: maxSlot };
  const properties = {
    label: { type: "string", minLength: 1, maxLength: 26 },
    start: slot,
    end: slot,
    ...(deadline && { target: { ...slot, type: "number", multipleOf: 1 } }),
  };
  return {
    type: "array", minItems: 1, maxItems: 6,
    description: "Tasks in the exact row order specified by the request, even when their work dates are out of chronological order.",
    items: { type: "object", additionalProperties: false, properties, required: Object.keys(properties) },
  };
}

export function validateScheduleTasks(value, schema) {
  const { properties } = schema.items;
  const tasks = requireList(value, "tasks", { min: schema.minItems, max: schema.maxItems, noun: "tasks" }).map((task, index) => {
    const field = `tasks[${index}]`;
    requireKnownFields(task, field, properties);
    const slot = (key) => requiredNumber(task[key], `${field}.${key}`, {
      min: properties[key].minimum, max: properties[key].maximum, integer: true,
    });
    const start = slot("start");
    const end = slot("end");
    if (end < start) throw new TypeError(`${field}.end must be at or after start`);
    const label = requiredText(task.label, `${field}.label`, { max: properties.label.maxLength });
    return { label, start, end, ...(properties.target && { target: slot("target") }) };
  });
  requireDistinctText(tasks.map(({ label }) => label), "task labels");
  return tasks;
}
