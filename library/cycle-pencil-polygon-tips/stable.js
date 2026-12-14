import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { PencilPolygonBody, layoutPencilPolygon } from "./cycle-pencil-polygon-tips.jsx";

export const id = "cycle-pencil-polygon-tips";

const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, center: 28, title: 22, description: 90 });

export const systemInstruction = `Show ${LIMITS.stages.min} to ${LIMITS.stages.max} stages of a repeating cycle as sharpened pencils laid tip to tail around a closed polygon, one pencil per stage running clockwise from the top, each pencil's barrel carrying the stage's title and its numbered description standing outside the polygon beside it, with an optional label in the middle. Use for writing and editorial cycles, iterative design or creative processes, content production loops, lesson or curriculum cycles, review and revision rounds.
Optionally give the center: what the cycle produces or serves, 1 to ${LIMITS.center} characters. Give the stages in cycle order, each with a title of 1 to ${LIMITS.title} characters (short enough to sit on one line of a pencil) and a description of 1 to ${LIMITS.description} characters saying specifically what happens in that stage. Every pencil is drawn the same size, so size carries no value; never invent numbers or dates.
${presentationInstruction("that names the cycle")}`;

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: { type: "string", minLength: 1, maxLength: LIMITS.center },
    stages: { type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max, items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "description"] } },
  },
  required: ["stages"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireKnownFields(stage, path, stageProperties);
  return { title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }), description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }) };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  const center = optionalText(value.center, "center", { max: LIMITS.center });
  return { ...presentationText(value), ...(center === undefined ? {} : { center }), stages };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutPencilPolygon(parameters, measureText, options);
  return { body: React.createElement(PencilPolygonBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
