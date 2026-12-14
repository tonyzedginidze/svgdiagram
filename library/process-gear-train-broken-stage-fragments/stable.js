import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredExactText,
  requiredText,
} from "svgdiagram-ai/kit";
import { GearTrainBody, layoutGearTrain } from "./process-gear-train-broken-stage-fragments.jsx";

export const id = "process-gear-train-broken-stage-fragments";

const LIMITS = Object.freeze({ stages: { min: 3, max: 5 }, title: 24, description: 64, failure: 96 });

export const systemInstruction = `Show ${LIMITS.stages.min} to ${LIMITS.stages.max} stages of one process as a row of meshed gears, one gear per stage in order, where exactly one stage broke: its gear lies shattered below its empty axle, leaving a gap in the train, with the failure reason under the fragments. Use for incident post-mortems, supply chain breaks, stalled approval chains, failed release pipelines or a broken step in customer onboarding.
Give the stages in order, each with a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what that stage does or did. Give focus as the exact title of the one stage that broke, and failure as 1 to ${LIMITS.failure} characters saying specifically what went wrong there. Equal gears show order only, never load, capacity or duration; never invent numbers, dates or causes the request does not support.
${presentationInstruction("that names the process and its failure")}`;

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: { type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max, items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "description"] } },
    focus: { type: "string", minLength: 1, maxLength: LIMITS.title, description: "Exact title of the one stage that broke." },
    failure: { type: "string", minLength: 1, maxLength: LIMITS.failure, description: "What went wrong at the broken stage." },
  },
  required: ["stages", "focus", "failure"],
};

export const options = {
  accent: { type: "color", label: "Gear color", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireKnownFields(stage, path, stageProperties);
  return { title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }), description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }) };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  const focus = requiredExactText(value.focus, "focus", { max: LIMITS.title });
  if (!stages.some((stage) => stage.title === focus)) throw new TypeError(`focus must be the exact title of one stage; "${focus}" matches none`);
  return { ...presentationText(value), stages, focus, failure: requiredText(value.failure, "failure", { max: LIMITS.failure }) };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutGearTrain(parameters, measureText, options);
  return { body: React.createElement(GearTrainBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
