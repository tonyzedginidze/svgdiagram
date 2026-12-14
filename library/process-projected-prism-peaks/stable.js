import React from "react";
import {
  DESIGN_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { ProjectedPrismPeaksBody, layoutProjectedPrismPeaks } from "./process-projected-prism-peaks.jsx";

export const id = "process-projected-prism-peaks";

const LIMITS = Object.freeze({
  stages: { min: 3, max: 5 },
  title: 28,
  description: 130,
});

export const systemInstruction = `Show ${LIMITS.stages.min} to ${LIMITS.stages.max} sequential process stages as a horizontal row of sculpted 3D faceted prism peaks resting on one shared baseline: each peak has a lit top roof, a vertical front face carrying the stage's icon, and a shaded right-hand tail tapering down to the baseline where the next peak begins, with its numbered heading (01 — Title) and concise description aligned directly beneath. It suits linear multi-stage processes across subjects such as product launch rollouts, enterprise onboarding, compliance audits, or supply-chain workflows. Give stages in left-to-right order, each with a distinct title (1 to ${LIMITS.title} characters), a concise informative description (1 to ${LIMITS.description} characters), and an icon (${NODE_ICON_INSTRUCTION}; for example tabler:compass, tabler:layout-grid, tabler:flask, tabler:rocket). Peak heights and widths are equal and schematic; never invent numbers, percentages, or dates. ${presentationInstruction("that names the sequential process")}`;

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1 },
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
      items: {
        type: "object",
        additionalProperties: false,
        properties: stageProperties,
        required: ["title", "description", "icon"],
      },
    },
  },
  required: ["stages"],
};

export const options = {
  ...Object.fromEntries(["typography", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Prism accent", optional: true },
};

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  return {
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(stage.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map(({ title }) => title), "stage titles");
  return {
    ...presentationText(value),
    stages,
  };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutProjectedPrismPeaks(parameters, measureText, options);
  return {
    body: React.createElement(ProjectedPrismPeaksBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
