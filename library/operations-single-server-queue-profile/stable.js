import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { SingleServerQueueBody, layoutSingleServerQueue } from "./operations-single-server-queue-profile.jsx";

export const id = "operations-single-server-queue-profile";
export const systemInstruction = `Show waiting and service for packing orders, inspection jobs, or requests handled by one initially idle server. Give one shared time unit up to 12 characters and five to nine jobs in chronological arrival order. Each job has a distinct label up to 18 characters, whole arrival time from 0 to 1,000, and whole service duration from 1 to 300. Ties use supplied order. Each job is served first come, first served, without interruption, and the queue count includes waiting jobs only. Use supplied arrivals and durations only. ${presentationInstruction("that names the queue and server")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 12},
    jobs: {
      "type": "array",
      "minItems": 5,
      "maxItems": 9,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 18
          },
          "arrival": {
            "type": "integer",
            "minimum": 0,
            "maximum": 1000
          },
          "duration": {
            "type": "integer",
            "minimum": 1,
            "maximum": 300
          }
        },
        "required": [
          "label",
          "arrival",
          "duration"
        ]
      }
    },
  },
  required: ["unit","jobs"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const schema = fields.jobs.items.properties;
  const jobs = requireList(input.jobs, "jobs", { min: fields.jobs.minItems, max: fields.jobs.maxItems }).map((entry, index) => {
    const field = "jobs[" + index + "]";
    requireKnownFields(entry, field, schema);
    return {
      label: requiredText(entry.label, field + ".label", { max: schema.label.maxLength }),
      arrival: requiredNumber(entry.arrival, field + ".arrival", { min: schema.arrival.minimum, max: schema.arrival.maximum, integer: true }),
      duration: requiredNumber(entry.duration, field + ".duration", { min: schema.duration.minimum, max: schema.duration.maximum, integer: true }),
    };
  });
  requireDistinctText(jobs.map(({ label }) => label), "job labels");
  if (jobs.some(({ arrival }, i) => i && arrival < jobs[i - 1].arrival)) throw new TypeError("The supplied arrival times must be in chronological order");
  return { ...presentationText(input), unit, jobs };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSingleServerQueue(parameters, measureText, options, localize);
  return { body: React.createElement(SingleServerQueueBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
