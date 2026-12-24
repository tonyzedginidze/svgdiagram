import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { QueueOrderWaitBraidBody, layoutQueueOrderWaitBraid } from "./process-queue-order-wait-braid.jsx";

export const id = "process-queue-order-wait-braid";
export const systemInstruction = `Compare two orders for one resource in a print batch, workshop or compute queue. Give the supplied timeUnit (1–10 characters) and two to six jobs in their original order, each with a distinct name (1–21 characters) and supplied duration from 0.01 to 10,000 in that unit. All jobs are ready at zero, the resource runs continuously, jobs cannot be interrupted, and there is no setup time. Compare supplied order to shortest duration first, breaking ties in supplied order. Waiting time equals start time. Never invent durations, priorities, deadlines or recommendations. ${presentationInstruction("that names the queued work and the one shared resource")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    timeUnit: {"type": "string", "minLength": 1, "maxLength": 10},
    jobs: {
      "type": "array",
      "minItems": 2,
      "maxItems": 6,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 21
          },
          "duration": {
            "type": "number",
            "minimum": 0.01,
            "maximum": 10000
          }
        },
        "required": [
          "name",
          "duration"
        ]
      }
    },
  },
  required: ["timeUnit","jobs"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const timeUnit=requiredText(input.timeUnit,"timeUnit",{max:fields.timeUnit.maxLength});
  const schema=fields.jobs.items.properties;
  const jobs=requireList(input.jobs,"jobs",{min:fields.jobs.minItems,max:fields.jobs.maxItems,noun:"jobs"}).map((record,i)=>{
    const field="jobs["+i+"]";
    requireKnownFields(record,field,schema);
    return {name:requiredText(record.name,field+".name",{max:schema.name.maxLength}),
      duration:requiredNumber(record.duration,field+".duration",{min:schema.duration.minimum,max:schema.duration.maximum})};
  });
  requireDistinctText(jobs.map(({name})=>name),"job names");
  return {...presentationText(input),timeUnit,jobs};
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutQueueOrderWaitBraid(parameters, measureText, options, localize);
  return { body: React.createElement(QueueOrderWaitBraidBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
