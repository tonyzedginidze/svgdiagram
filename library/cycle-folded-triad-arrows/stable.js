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
import { FoldedTriadArrowsBody, layoutFoldedTriadArrows } from "./cycle-folded-triad-arrows.jsx";

export const id = "cycle-folded-triad-arrows";

const LIMITS = Object.freeze({
  stages: 3,
  label: 26,
  description: 108,
});

const stageProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction =
  "Show a three-stage continuous cycle as three thick folded-ribbon arrows interlocked at 120-degree rotational symmetry around a central hexagonal opening, " +
  "paired with three linked outer callout cards. Stages read clockwise starting from the top-left arrow (01), to the top-right arrow (02), to the bottom arrow (03). " +
  `Give exactly ${LIMITS.stages} stages in cycle order, each with a distinct label (1–${LIMITS.label} characters), ` +
  `a specific, informative description (1–${LIMITS.description} characters), and a supported icon. ` +
  "Preserve the supplied stage order and wording; never invent metrics or dates. " +
  "Icons: use a fitting Tabler icon such as tabler:radar, tabler:code, tabler:rocket, tabler:bulb, tabler:users or tabler:refresh, " +
  "or a supported thesvg-color logo (-light variant when available) for a named product, company or technology. " +
  presentationInstruction("that names the three-stage cycle or loop");

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: LIMITS.stages,
      maxItems: LIMITS.stages,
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
    min: LIMITS.stages,
    max: LIMITS.stages,
    noun: "stages",
  }).map(validStage);
  requireDistinctText(stages.map((s) => s.label), "Stage labels");
  return { ...presentationText(value), stages };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutFoldedTriadArrows(parameters, measureText);
  return {
    body: React.createElement(FoldedTriadArrowsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
