import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { HeadProfileRingBody, layoutHeadProfileRing } from "./cycle-head-profile-ring.jsx";

export const id = "cycle-head-profile-ring";

const LIMITS = Object.freeze({ stages: { min: 4, max: 8 }, center: 24, title: 24, description: 80 });

export const systemInstruction = `Show ${LIMITS.stages.min} to ${LIMITS.stages.max} steps of a repeating thinking or learning cycle as a human head in side view whose skull is a ring of segments, one per step, running from the throat up the face and over the head to the nape, with the cycle's focus in a disc at the center and each step's title and description beside the head. Use for decision cycles, problem solving, design thinking, learning stages, coaching or reflection loops, research methods.
Give the center: the focus the cycle serves, 1 to ${LIMITS.center} characters. Give the steps in cycle order, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what happens in that step, and one icon id: a Tabler icon that fits (such as tabler:search, tabler:bulb, tabler:target, tabler:scale, tabler:refresh, tabler:users) or the thesvg-color logo of a named product, taking its -light variant when it has one. Every segment is drawn the same size, so size carries no value; never invent numbers.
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
    center: { type: "string", minLength: 1, maxLength: LIMITS.center },
    stages: { type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max, items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "description", "icon"] } },
  },
  required: ["center", "stages"],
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
  const center = requiredText(value.center, "center", { max: LIMITS.center });
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "steps" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "step titles");
  return { ...presentationText(value), center, stages };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutHeadProfileRing(parameters, measureText, options);
  return { body: React.createElement(HeadProfileRingBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
