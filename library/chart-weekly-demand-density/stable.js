import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { WeeklyDemandBody, layoutWeeklyDemand } from "./chart-weekly-demand-density.jsx";

export const id = "chart-weekly-demand-density";
export const systemInstruction = `Show the concentration of observed demand by weekday and local time alongside totals by weekday and four-hour interval. Use for arrivals, orders or support requests on one local clock. Give a measureLabel up to 24 characters, and seven distinct weekday labels up to 12 characters in Monday-to-Sunday order. Supply 18 to 70 observed timestamp batches. Each observation has weekdayIndex 0 to 6, minute 0 to 1439 since local midnight, and a whole count from 1 to 1000000. Keep the supplied observation times and counts, including batches sharing an exact timestamp. Never invent a timestamp or batch. ${presentationInstruction("that names the observed weekly demand")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    measureLabel: {"type": "string", "minLength": 1, "maxLength": 24},
    weekdays: {
      "type": "array",
      "minItems": 7,
      "maxItems": 7,
      "items": {
        "type": "string",
        "minLength": 1,
        "maxLength": 12
      }
    },
    observations: {
      "type": "array",
      "minItems": 18,
      "maxItems": 70,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "weekdayIndex": {
            "type": "integer",
            "minimum": 0,
            "maximum": 6
          },
          "minute": {
            "type": "integer",
            "minimum": 0,
            "maximum": 1439
          },
          "count": {
            "type": "integer",
            "minimum": 1,
            "maximum": 1000000
          }
        },
        "required": [
          "weekdayIndex",
          "minute",
          "count"
        ]
      }
    },
  },
  required: ["measureLabel","weekdays","observations"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const measureLabel = requiredText(input.measureLabel, "measureLabel", { max: fields.measureLabel.maxLength });
  const weekdays = requireList(input.weekdays, "weekdays", { min: fields.weekdays.minItems, max: fields.weekdays.maxItems, noun: "weekday labels" }).map((label, i) =>
    requiredText(label, "weekdays[" + i + "]", { max: fields.weekdays.items.maxLength }));
  requireDistinctText(weekdays, "weekday labels");
  const schema = fields.observations.items.properties;
  const observations = requireList(input.observations, "observations", { min: fields.observations.minItems, max: fields.observations.maxItems, noun: "timestamp batches" }).map((entry, i) => {
    const field = "observations[" + i + "]";
    requireKnownFields(entry, field, schema);
    return Object.fromEntries(Object.entries(schema).map(([key, props]) => [
      key, requiredNumber(entry[key], field + "." + key, { min: props.minimum, max: props.maximum, integer: true }),
    ]));
  });
  return { ...presentationText(input), measureLabel, weekdays, observations };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutWeeklyDemand(parameters, measureText, options, localize);
  return { body: React.createElement(WeeklyDemandBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
