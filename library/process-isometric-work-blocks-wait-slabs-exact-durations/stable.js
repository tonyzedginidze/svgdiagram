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
import { WorkWaitBlocksBody, layoutWorkWaitBlocks, processTotals } from "./process-isometric-work-blocks-wait-slabs-exact-durations.jsx";

export const id = "process-isometric-work-blocks-wait-slabs-exact-durations";

const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, label: 16, suffix: 12 });

export const systemInstruction =
  `Show where the time goes in one ordered process of ${LIMITS.stages.min}–${LIMITS.stages.max} stages, drawn as solid blocks in one row on a plinth: each block's height is exactly its stage's work time and the floor gap before each later stage is exactly the waiting time between the previous stage's end and its start. ` +
  "Suits order fulfilment, hiring pipelines, loan or claim approval, feature delivery, support tickets and any value stream where work time and waiting time are known. The renderer adds up the work time, the waiting time and the lead time, their sum; do not supply totals. " +
  `Give stages in process order with distinct labels of 1–${LIMITS.label} characters, a duration: the supplied work or processing time of that stage, zero or more, and a wait: the supplied waiting time before that stage starts, zero or more, on every stage except the first, which has none. ` +
  `Every duration and wait uses one common time unit, given as suffix of 1–${LIMITS.suffix} characters such as days, hours or h; when the request mixes units, convert them exactly to one of them. Keep the supplied order and values exactly; never invent, round, sort or merge stages, durations or waits. ` +
  presentationInstruction("that names the process");

const stageProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  duration: { type: "number", minimum: 0, description: "The supplied work or processing time of this stage, in the common time unit." },
  wait: { type: "number", minimum: 0, description: "The supplied waiting time between the previous stage's end and this stage's start, in the common time unit. Omit it on the first stage only." },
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
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["label", "duration"] },
    },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix, description: "The common time unit of every duration and wait." },
  },
  required: ["stages", "suffix"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "ordered stages" }).map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageProperties);
    const label = requiredText(stage.label, `${field}.label`, { max: LIMITS.label });
    const duration = requiredNumber(stage.duration, `${field}.duration`, { min: 0 });
    if (!index) {
      if (stage.wait !== undefined) throw new TypeError("stages[0].wait must be omitted: nothing comes before the first stage");
      return { label, duration };
    }
    return { label, duration, wait: requiredNumber(stage.wait, `${field}.wait`, { min: 0 }) };
  });
  requireDistinctText(stages.map((stage) => stage.label), "stage labels");
  Object.entries(processTotals(stages)).forEach(([name, total]) => requiredNumber(total, `${name} time total`, { min: 0 }));
  return { ...presentationText(value), stages, suffix: requiredText(value.suffix, "suffix", { max: LIMITS.suffix }) };
}

export function render({ title, subtext, ...process }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutWorkWaitBlocks(process, measureText, options, localize);
  return { body: React.createElement(WorkWaitBlocksBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
