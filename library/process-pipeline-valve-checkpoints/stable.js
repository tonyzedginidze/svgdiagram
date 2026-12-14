import React from "react";
import {
  DESIGN_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields,
  requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { PipelineValveBody, layoutPipelineValves } from "./process-pipeline-valve-checkpoints.jsx";

export const id = "process-pipeline-valve-checkpoints";

const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, label: 22, description: 64, outcomeLabel: 24, outcomeDescription: 48 });

export const systemInstruction = `Show a fixed sequence of ${LIMITS.stages.min} to ${LIMITS.stages.max} checkpoints as valves set into one pipeline: everything enters at the left, passes through each valve in order, and leaves through an outlet that delivers the outcome. It suits a data pipeline, a software release pipeline, an approval workflow, quality gates on a production line, a content review process, or a hiring screen. Give the stages in process order, each with a distinct label of 1 to ${LIMITS.label} characters naming the checkpoint, a description of 1 to ${LIMITS.description} characters saying specifically what the checkpoint does or what it lets through, and an icon. Give the outcome the pipeline delivers: a label of 1 to ${LIMITS.outcomeLabel} characters and, only when the request supports it, a description of up to ${LIMITS.outcomeDescription} characters. Valves are equal and evenly spaced and say nothing about volume, duration or pass rates; never invent numbers, and include a number in a description only when the request supplies it. ${NODE_ICON_INSTRUCTION} ${presentationInstruction("that names the pipeline and what it delivers")}`;

const stageProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

const outcomeProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.outcomeLabel },
  description: { type: "string", minLength: 1, maxLength: LIMITS.outcomeDescription },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["label", "description", "icon"] },
    },
    outcome: { type: "object", additionalProperties: false, properties: outcomeProperties, required: ["label"] },
  },
  required: ["stages", "outcome"],
};

export const options = {
  ...Object.fromEntries(["typography", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Valve accent", optional: true },
};

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireKnownFields(stage, path, stageProperties);
  return {
    label: requiredText(stage.label, `${path}.label`, { max: LIMITS.label }),
    description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(stage.icon, `${path}.icon`),
  };
}

function validOutcome(outcome) {
  requireKnownFields(outcome, "outcome", outcomeProperties);
  const description = optionalText(outcome.description, "outcome.description", { max: LIMITS.outcomeDescription });
  return { label: requiredText(outcome.label, "outcome.label", { max: LIMITS.outcomeLabel }), ...(description !== undefined && { description }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map(({ label }) => label), "stage labels");
  return { ...presentationText(value), stages, outcome: validOutcome(value.outcome) };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutPipelineValves(parameters, measureText, options);
  return { body: React.createElement(PipelineValveBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
