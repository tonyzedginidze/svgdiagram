import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { InterlacedArcsBody, layoutInterlacedArcs } from "./cycle-interlaced-s-arcs.jsx";

export const id = "cycle-interlaced-s-arcs";

const LIMITS = Object.freeze({ stages: { min: 4, max: 8 }, title: 24, description: 80 });

export const systemInstruction = `Show a continuous cycle of ${LIMITS.stages.min} to ${LIMITS.stages.max} stages as interlaced outward-facing concave arcs woven into a braided ring: each stage owns one scalloped bay numbered in cycle order, with its icon badge, step pill, title and description aligned in flanking left and right columns. Use for recurring loops where every stage feeds the next and the last feeds the first, such as a product growth loop, a continuous improvement routine, an annual planning cycle or a customer lifecycle.
Give the stages in clockwise cycle order, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what happens or is produced in that stage, and one icon id: a Tabler icon that fits (such as tabler:compass, tabler:list-check, tabler:pencil, tabler:code, tabler:rocket, tabler:users, tabler:chart-line, tabler:refresh), or the thesvg-color logo of a named product, taking its -light variant when it has one. Equal arcs show order and recurrence only, never duration or effort; never invent dates or numbers.
${presentationInstruction("that names the cycle")}`;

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
    stages: {
      type: "array",
      minItems: LIMITS.stages.min,
      maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "description", "icon"] },
    },
  },
  required: ["stages"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireKnownFields(stage, path, stageProperties);
  return {
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(stage.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  return { ...presentationText(value), stages };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutInterlacedArcs(parameters, measureText, options);
  return { body: React.createElement(InterlacedArcsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
