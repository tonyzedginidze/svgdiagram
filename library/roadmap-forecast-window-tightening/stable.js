import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, calendarDay, requireList,
} from "svgdiagram-ai/kit";
import { ForecastWindowTighteningBody, layoutForecastWindowTightening } from "./roadmap-forecast-window-tightening.jsx";

export const id = "roadmap-forecast-window-tightening";
export const systemInstruction = `Give one targetDate and 3 to 5 reviews in chronological order as Gregorian YYYY-MM-DD dates. Each checkpoint gives its reporting date and the explicitly recorded earliestDate and latestDate for the same milestone. The earliest forecast cannot precede that review and the latest forecast cannot precede the earliest. Keep supplied dates as recorded. The window is a stated range, with no probability or confidence level inferred. Do not add reviews, dates, a target or a distribution. ${presentationInstruction("that names the delivery milestone")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    targetDate: {"type": "string", "format": "date", "minLength": 10, "maxLength": 10},
    checkpoints: {
      "type": "array",
      "minItems": 3,
      "maxItems": 5,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "date": {
            "type": "string",
            "format": "date",
            "minLength": 10,
            "maxLength": 10
          },
          "earliestDate": {
            "type": "string",
            "format": "date",
            "minLength": 10,
            "maxLength": 10
          },
          "latestDate": {
            "type": "string",
            "format": "date",
            "minLength": 10,
            "maxLength": 10
          }
        },
        "required": [
          "date",
          "earliestDate",
          "latestDate"
        ]
      }
    },
  },
  required: ["targetDate","checkpoints"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  calendarDay(input.targetDate, "targetDate");
  const schema = fields.checkpoints.items.properties;
  let previous = -Infinity;
  const checkpoints = requireList(input.checkpoints, "checkpoints", { min: fields.checkpoints.minItems, max: fields.checkpoints.maxItems }).map((item, index) => {
    const field = "checkpoints[" + index + "]";
    requireKnownFields(item, field, schema);
    const from = calendarDay(item.date, field + ".date");
    const early = calendarDay(item.earliestDate, field + ".earliestDate");
    const late = calendarDay(item.latestDate, field + ".latestDate");
    if (from <= previous) throw new TypeError("Review dates must be strictly chronological");
    if (early < from || late < early) throw new TypeError("Forecast windows must be ordered and start on or after the review date");
    previous = from;
    return { date: item.date, earliestDate: item.earliestDate, latestDate: item.latestDate };
  });
  return { ...presentationText(input), targetDate: input.targetDate, checkpoints };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutForecastWindowTightening(parameters, measureText, options, localize);
  return { body: React.createElement(ForecastWindowTighteningBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
