import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { SteppedCloverLoopsBody, layoutSteppedCloverLoops } from "./process-stepped-clover-loops.jsx";

export const id = "process-stepped-clover-loops";

const LIMITS = Object.freeze({
  minStages: 3,
  maxStages: 5,
  label: 24,
  description: 108,
});

const stageProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction =
  "Show three to five linked stages climbing diagonally from bottom-left to top-right as interlocking double-looped clover ribbon units, " +
  "each cradling an icon in its upper-left loop and its two-digit step index in its lower-right loop, flanked by linked callout cards. " +
  `Give ${LIMITS.minStages} to ${LIMITS.maxStages} stages in ascending sequence order, each with a distinct label ` +
  `(1–${LIMITS.label} characters), a specific, informative description (1–${LIMITS.description} characters), and a supported icon. ` +
  "Preserve the supplied stage order and wording; never invent metrics or dates. " +
  "Icons: use a fitting Tabler icon such as tabler:compass, tabler:users-group, tabler:activity, tabler:chart-bar, tabler:bulb or tabler:target, " +
  "or a supported thesvg-color logo (-light variant when available) for a named product, company or technology. " +
  presentationInstruction("that names the stepped multi-stage process or cadence");

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: LIMITS.minStages,
      maxItems: LIMITS.maxStages,
      items: {
        type: "object",
        additionalProperties: false,
        properties: stageProperties,
        required: ["label", "description", "icon"],
      },
    },
  },
  required: ["stages"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

function validStage(stage, index) {
  const field = `stages[${index}]`;
  requireObject(stage, field);
  requireKnownFields(stage, field, stageProperties);
  return {
    label: requiredText(stage.label, `${field}.label`, { max: LIMITS.label }),
    description: requiredText(stage.description, `${field}.description`, { max: LIMITS.description }),
    icon: requiredIcon(stage.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", {
    min: LIMITS.minStages,
    max: LIMITS.maxStages,
    noun: "stages",
  }).map(validStage);
  requireDistinctText(stages.map((s) => s.label), "Stage labels");
  return { ...presentationText(value), stages };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutSteppedCloverLoops(parameters, measureText);
  return {
    body: React.createElement(SteppedCloverLoopsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
