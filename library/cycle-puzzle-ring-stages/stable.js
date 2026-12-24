import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { PuzzleCycleBody, layoutPuzzleCycle } from "./cycle-puzzle-ring-stages.jsx";

export const id = "cycle-puzzle-ring-stages";

const LIMITS = Object.freeze({ minStages: 4, maxStages: 6, center: 22, title: 24, description: 84 });

export const systemInstruction = `Show ${LIMITS.minStages} to ${LIMITS.maxStages} recurring stages of a closed cycle as a sculpted 3D ring of interlocking circular jigsaw pieces around a central hub: each piece locks clockwise into the next stage, carries a centered circular icon badge, and connects by a marker and leader to its numbered flanking title and description. Use for continuous improvement loops, product development lifecycles, customer retention cycles, or recurring operational processes.
Give a short center label of 1 to ${LIMITS.center} characters naming the recurring cycle, and ${LIMITS.minStages} to ${LIMITS.maxStages} stages in clockwise order starting at the upper-right stage. Each stage has a distinct title of 1 to ${LIMITS.title} characters, a concise description of 1 to ${LIMITS.description} characters stating specifically what happens in that stage, and one icon id: a Tabler icon that fits (such as tabler:eye, tabler:target, tabler:bulb, tabler:settings, tabler:chart-bar, tabler:refresh) or the thesvg-color logo of a named product, taking its -light variant when it has one. Equal arc lengths are schematic and carry no duration or numeric weight; never invent numbers, percentages, or dates.
${presentationInstruction("that names the recurring cycle")}`;

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: { type: "string", minLength: 1, maxLength: LIMITS.center },
    stages: {
      type: "array",
      minItems: LIMITS.minStages,
      maxItems: LIMITS.maxStages,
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
  accent: { type: "color", label: "Accent", optional: true },
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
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
  const stages = requireList(value.stages, "stages", { min: LIMITS.minStages, max: LIMITS.maxStages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  return { ...presentationText(value), center, stages };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPuzzleCycle(parameters, measureText, options, localize);
  return { body: React.createElement(PuzzleCycleBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
