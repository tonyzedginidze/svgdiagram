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
import { FoldedApertureSquareBody, layoutFoldedApertureSquare } from "./cycle-folded-aperture-square.jsx";

export const id = "cycle-folded-aperture-square";

const LIMITS = Object.freeze({
  stages: 4,
  label: 22,
  description: 88,
});

export const systemInstruction = `Show a four-stage continuous cycle as an origami-folded pinwheel square around a central square aperture, with four bevel-linked corner detail cards arranged clockwise from top-left. It suits quarterly planning loops, PDCA cycles, product discovery-delivery cadences, and operational improvement loops.
stages holds exactly ${LIMITS.stages} ordered stages in clockwise order starting from top-left (1: top-left, 2: top-right, 3: bottom-right, 4: bottom-left). Each stage has label (short 1–3 word heading, up to ${LIMITS.label} characters), description (concise explanation, up to ${LIMITS.description} characters), and icon (a fitting Tabler icon such as tabler:search, tabler:target-arrow, tabler:rocket, or tabler:chart-bar, or a thesvg-color logo for a named product or company). Stage numbers (01–04) derive automatically; do not prefix labels with numbers. Never invent metrics, dates, or percentages. ${presentationInstruction("that names the cycle or process")}`;

const stageSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.label },
    description: { type: "string", minLength: 1, maxLength: LIMITS.description },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["label", "description", "icon"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: LIMITS.stages,
      maxItems: LIMITS.stages,
      items: stageSchema,
    },
  },
  required: ["stages"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rawStages = requireList(value.stages, "stages", {
    min: LIMITS.stages,
    max: LIMITS.stages,
    noun: "cycle stages",
  });
  const stages = rawStages.map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageSchema.properties);
    return {
      label: requiredText(stage.label, `${field}.label`, { max: LIMITS.label }),
      description: requiredText(stage.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(stage.icon, `${field}.icon`),
    };
  });
  requireDistinctText(stages.map((stage) => stage.label), "stages.label");
  return {
    ...presentationText(value),
    stages,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutFoldedApertureSquare(parameters, measureText, renderOptions);
  return {
    body: React.createElement(FoldedApertureSquareBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
