import React from "react";
import {
  DESIGN_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, presentationInstruction,
  presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { BoomerangRingBody, layoutBoomerangRing } from "./cycle-boomerang-ring.jsx";

export const id = "cycle-boomerang-ring";

const LIMITS = Object.freeze({
  stages: { min: 4, max: 6 },
  center: 28,
  title: 24,
  description: 96,
});

export const systemInstruction = `Show ${LIMITS.stages.min} to ${LIMITS.stages.max} repeating cycle stages as sculpted beveled boomerang blades pointing inward around a central hub medallion, each cradling a circular icon badge linked to a symmetrical flanking stage column. It suits closed-loop processes such as product growth lifecycles, continuous quality improvement, customer retention flywheels, or security operations cycles. Give a short center label (1 to ${LIMITS.center} characters) naming the shared core outcome, and stages in clockwise order (01 to 0N), each with a distinct title (1 to ${LIMITS.title} characters), a concise informative description (1 to ${LIMITS.description} characters), and an icon (${NODE_ICON_INSTRUCTION}). Stage arcs are equal and schematic; never invent numbers, percentages, or dates. ${presentationInstruction("that names the repeating cycle")}`;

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
    center: { type: "string", minLength: 1, maxLength: LIMITS.center },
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
  required: ["center", "stages"],
};

export const options = {
  ...Object.fromEntries(["typography", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Boomerang accent", optional: true },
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
  const center = requiredText(value.center, "center", { max: LIMITS.center });
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map(({ title }) => title), "stage titles");

  return {
    ...presentationText(value),
    center,
    stages,
  };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutBoomerangRing(parameters, measureText, options);
  return {
    body: React.createElement(BoomerangRingBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
