import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { ValueStreamLadderBody, layoutValueStreamLadder, streamTotals } from "./process-value-stream-ladder.jsx";

export const id = "process-value-stream-ladder";

const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, label: 16, suffix: 12, queue: 24 });

export const systemInstruction =
  `Show a value stream of ${LIMITS.stages.min}–${LIMITS.stages.max} ordered stages on its lead-time ladder: an extruded stepped strip on one time scale where each stage's wait is a raised step carrying one crate per queued item and its processing time is a low step with a process block standing on it. ` +
  "Suits value stream maps of order fulfilment, manufacturing lines, loan or claim processing, hiring pipelines and software delivery. The renderer adds up the lead time, the process time and the flow efficiency; do not supply totals. " +
  `Give stages in process order with distinct labels of 1–${LIMITS.label} characters; a wait: the supplied time items wait before that stage starts, more than zero; a queue: the supplied whole number of items waiting before that stage, 0–${LIMITS.queue}; and a duration: the supplied processing time of that stage, more than zero. ` +
  `Every wait and duration uses one common time unit, given as suffix of 1–${LIMITS.suffix} characters such as days, hours or h; when the request mixes units, convert them exactly to one of them. Keep the supplied order and values exactly; never invent, round, sort or merge stages, waits, queues or durations. ` +
  presentationInstruction("that names the value stream");

const stageProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  wait: { type: "number", exclusiveMinimum: 0, description: "The supplied time items wait before this stage starts, in the common time unit." },
  queue: { type: "integer", minimum: 0, maximum: LIMITS.queue, description: "The supplied whole number of items waiting before this stage." },
  duration: { type: "number", exclusiveMinimum: 0, description: "The supplied processing time of this stage, in the common time unit." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: LIMITS.stages.min,
      maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["label", "wait", "queue", "duration"] },
    },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix, description: "The common time unit of every wait and duration." },
  },
  required: ["stages", "suffix"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

const positive = (value, field) => {
  const amount = requiredNumber(value, field, { min: 0 });
  if (amount === 0) throw new TypeError(`${field} must be more than zero`);
  return amount;
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "ordered stages" }).map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageProperties);
    const queue = requiredNumber(stage.queue, `${field}.queue`, { min: 0, max: LIMITS.queue, integer: true });
    return {
      label: requiredText(stage.label, `${field}.label`, { max: LIMITS.label }),
      wait: positive(stage.wait, `${field}.wait`),
      queue,
      duration: positive(stage.duration, `${field}.duration`),
    };
  });
  requireDistinctText(stages.map((stage) => stage.label), "stage labels");
  Object.entries(streamTotals(stages)).forEach(([name, total]) => requiredNumber(total, `${name} time total`, { min: 0 }));
  return { ...presentationText(value), stages, suffix: requiredText(value.suffix, "suffix", { max: LIMITS.suffix }) };
}

export function render({ title, subtext, ...stream }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutValueStreamLadder(stream, measureText, options, localize);
  return { body: React.createElement(ValueStreamLadderBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
