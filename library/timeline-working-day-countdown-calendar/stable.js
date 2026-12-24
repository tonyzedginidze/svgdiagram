import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, calendarDay, requireDistinctText, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { WorkingDayCountdownCalendarBody, countWorkdays, layoutWorkingDayCountdownCalendar, workingWeekday } from "./timeline-working-day-countdown-calendar.jsx";

export const id = "timeline-working-day-countdown-calendar";
export const systemInstruction = `Give one receivedDate and integer workingDaysDue from 2 to 8. Give exactly two distinctly named calendars with 4 to 7 distinct workingWeekdays as integers Monday=1 through Sunday=7. Give 0 to 10 closures with a group naming an exact calendar, exact Gregorian date and label. Each calendar has up to five date exceptions. Closure dates must be after receipt, within the next 31 days, unique within each calendar, and on a normally working weekday for that calendar. Count eligible dates strictly after receipt. Use only the supplied calendars and infer no holidays or legal deadlines. ${presentationInstruction("that names the service countdown")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    receivedDate: {"type": "string", "format": "date", "minLength": 10, "maxLength": 10},
    workingDaysDue: {"type": "integer", "minimum": 2, "maximum": 8},
    calendars: {
      "type": "array",
      "minItems": 2,
      "maxItems": 2,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 21
          },
          "workingWeekdays": {
            "type": "array",
            "minItems": 4,
            "maxItems": 7,
            "items": {
              "type": "integer",
              "minimum": 1,
              "maximum": 7
            }
          }
        },
        "required": [
          "name",
          "workingWeekdays"
        ]
      }
    },
    closures: {
      "type": "array",
      "minItems": 0,
      "maxItems": 10,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "group": {
            "type": "string",
            "minLength": 1,
            "maxLength": 21
          },
          "date": {
            "type": "string",
            "format": "date",
            "minLength": 10,
            "maxLength": 10
          },
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 22
          }
        },
        "required": [
          "group",
          "date",
          "label"
        ]
      }
    },
  },
  required: ["receivedDate","workingDaysDue","calendars","closures"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const received = calendarDay(input.receivedDate, "receivedDate");
  const workingDaysDue = requiredNumber(input.workingDaysDue, "workingDaysDue", { min: fields.workingDaysDue.minimum, max: fields.workingDaysDue.maximum, integer: true });
  const props = fields.calendars.items.properties;
  const calendars = requireList(input.calendars, "calendars", { min: fields.calendars.minItems, max: fields.calendars.maxItems }).map((item, i) => {
    const field = "calendars[" + i + "]";
    requireKnownFields(item, field, props);
    const name = requiredExactText(item.name, field + ".name", { max: props.name.maxLength });
    const workingWeekdays = requireList(item.workingWeekdays, field + ".workingWeekdays", { min: props.workingWeekdays.minItems, max: props.workingWeekdays.maxItems })
      .map((value, j) => requiredNumber(value, field + ".workingWeekdays[" + j + "]", { min: 1, max: 7, integer: true }));
    if (new Set(workingWeekdays).size !== workingWeekdays.length) throw new TypeError(field + " must list distinct weekdays");
    return { name, workingWeekdays };
  });
  requireDistinctText(calendars.map(({ name }) => name), "calendar names");
  const names = new Map(calendars.map((item) => [item.name, item.workingWeekdays]));
  const schema = fields.closures.items.properties;
  const closures = requireList(input.closures, "closures", { min: fields.closures.minItems, max: fields.closures.maxItems }).map((item, index) => {
    const field = "closures[" + index + "]";
    requireKnownFields(item, field, schema);
    const group = requiredExactText(item.group, field + ".group", { max: schema.group.maxLength });
    const day = calendarDay(item.date, field + ".date");
    const label = requiredText(item.label, field + ".label", { max: schema.label.maxLength });
    if (!names.get(group)?.includes(workingWeekday(day))) throw new TypeError(field + " must fall on a normally working weekday of a supplied calendar");
    if (day <= received || day > received + 31) throw new TypeError(field + " must occur in the next 31 days after receipt");
    return { group, date: item.date, label };
  });
  if (new Set(closures.map(({ group, date }) => JSON.stringify([group, date]))).size !== closures.length) throw new TypeError("A calendar date may be closed only once");
  if (calendars.some(({ name }) => closures.filter(({ group }) => group === name).length > 5)) throw new TypeError("Each calendar accepts up to five closures");
  for (const { name, workingWeekdays } of calendars) {
    const closedDays = new Set(closures.filter(({ group }) => group === name).map(({ date }) => calendarDay(date, "date")));
    countWorkdays(received, workingDaysDue, workingWeekdays, closedDays);
  }
  return { ...presentationText(input), receivedDate: input.receivedDate, workingDaysDue, calendars, closures };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutWorkingDayCountdownCalendar(parameters, measureText, options, localize);
  return { body: React.createElement(WorkingDayCountdownCalendarBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
