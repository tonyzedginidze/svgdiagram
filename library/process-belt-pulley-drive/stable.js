import React from "react";
import {
  DESIGN_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { BeltPulleyDriveBody, layoutBeltPulleyDrive } from "./process-belt-pulley-drive.jsx";

export const id = "process-belt-pulley-drive";

const LIMITS = Object.freeze({ stages: { min: 4, max: 7 }, label: 26, description: 72 });

export const systemInstruction = `Show a sequence of ${LIMITS.stages.min} to ${LIMITS.stages.max} stages as a belt drive: one pulley per stage, alternating low and high from left to right, each joined to the next by its own belt, so every stage visibly drives the one after it. It suits a sales pipeline, a content production line, a hiring process, an operating model where each team feeds the next, or a product delivery chain. Give the stages in process order, each with a distinct label of 1 to ${LIMITS.label} characters naming the stage, a description of 1 to ${LIMITS.description} characters saying specifically what the stage does or hands to the next, and an icon. Pulleys are equal in size and say nothing about volume, effort or duration. ${NODE_ICON_INSTRUCTION} ${presentationInstruction("that names the process")}`;

const stageProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: { type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max, items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["label", "description", "icon"] } },
  },
  required: ["stages"],
};

export const options = {
  ...Object.fromEntries(["typography", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Pulley accent", optional: true },
};

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  return {
    label: requiredText(stage.label, `${path}.label`, { max: LIMITS.label }),
    description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(stage.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map(({ label }) => label), "stage labels");
  return { ...presentationText(value), stages };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutBeltPulleyDrive(parameters, measureText, options);
  return { body: React.createElement(BeltPulleyDriveBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
