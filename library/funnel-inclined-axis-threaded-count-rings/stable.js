import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ThreadedRingFunnelBody, layoutThreadedRingFunnel } from "./funnel-inclined-axis-threaded-count-rings.jsx";

export const id = "funnel-inclined-axis-threaded-count-rings";

// The last stage keeps at least 1 / minShareDivisor of the first, so its ring stays a readable ring at scale.
const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, title: 24, minShareDivisor: 5 });

export const systemInstruction = `Show a funnel of ${LIMITS.stages.min} to ${LIMITS.stages.max} stages as thick solid rings threaded on one tilted tapering axis, each ring's diameter exactly proportional to its stage's supplied whole count, for sales pipelines, hiring funnels, grant or application reviews and sign-up to purchase journeys.
Give the stages in funnel order, each with a title of 1 to ${LIMITS.title} characters and its supplied count as a whole number of one or more. Counts never increase from one stage to the next, and the last count is at least a fifth of the first. Conversion from the previous stage is calculated by the drawing; never supply, invent or round counts.
${presentationInstruction("that names the funnel")}`;

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  count: { type: "integer", minimum: 1 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "count"] },
    },
  },
  required: ["stages"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  return { title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }), count: requiredNumber(stage.count, `${path}.count`, { min: 1, integer: true }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  stages.slice(1).forEach((stage, index) => {
    if (stage.count > stages[index].count) throw new TypeError(`stages[${index + 1}].count must not exceed the previous stage's count`);
  });
  if (BigInt(stages.at(-1).count) * BigInt(LIMITS.minShareDivisor) < BigInt(stages[0].count)) {
    throw new TypeError(`The last stage's count must be at least 1/${LIMITS.minShareDivisor} of the first stage's count`);
  }
  return { ...presentationText(value), stages };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutThreadedRingFunnel(parameters, measureText, options, localize);
  return { body: React.createElement(ThreadedRingFunnelBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
