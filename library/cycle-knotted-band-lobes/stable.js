import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { KnottedBandBody, layoutKnottedBand } from "./cycle-knotted-band-lobes.jsx";

export const id = "cycle-knotted-band-lobes";

const LIMITS = Object.freeze({ stages: { min: 6, max: 8 }, title: 24, description: 80 });

export const systemInstruction = `Show a continuous cycle of ${LIMITS.stages.min} to ${LIMITS.stages.max} stages as one closed band knotted into a rosette: each stage is one lobe of the band, with the stage's icon in the lobe's opening, the band changing color from stage to stage, and numbered notes read clockwise from the top. Use for loops where every stage feeds the next and the last feeds the first, such as a delivery loop, a customer lifecycle, a continuous improvement routine or a recurring planning cycle.
Give the stages in cycle order, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what happens or is produced in that stage, and one icon id: a Tabler icon that fits (such as tabler:map, tabler:code, tabler:checklist, tabler:rocket, tabler:users, tabler:chart-line), or the thesvg-color logo of a named product, taking its -light variant when it has one. Equal lobes show order and recurrence only, never duration or effort; never invent dates or numbers.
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
    stages: { type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max, items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "description", "icon"] } },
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
  const layout = layoutKnottedBand(parameters, measureText, options);
  return { body: React.createElement(KnottedBandBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
