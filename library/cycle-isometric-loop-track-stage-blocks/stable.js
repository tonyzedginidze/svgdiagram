import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requiredText,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import { LoopTrackBody, layoutLoopTrack } from "./cycle-isometric-loop-track-stage-blocks.jsx";

export const id = "cycle-isometric-loop-track-stage-blocks";

const LIMITS = Object.freeze({ stages: { min: 4, max: 6 }, title: 22, description: 72, center: 28 });

export const systemInstruction =
  `Show a recurring cycle of ${LIMITS.stages.min} to ${LIMITS.stages.max} stages as solid blocks seated on one closed isometric track, listed in cycle order; the last stage hands back to the first. ` +
  "Suits delivery, feedback, learning, improvement and operating loops. " +
  `Each stage has a title up to ${LIMITS.title} characters naming the stage and a description up to ${LIMITS.description} characters saying specifically what that stage produces or hands to the next one. ` +
  `Optionally give a center up to ${LIMITS.center} characters naming what the loop sustains. ` +
  "Track lengths and block sizes are schematic: never imply durations, effort or quantities, and do not invent numbers. " +
  presentationInstruction("that names the cycle");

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
    stages: {
      type: "array",
      minItems: LIMITS.stages.min,
      maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "description"] },
    },
  },
  required: ["stages"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map((stage, index) => {
    const path = `stages[${index}]`;
    requireKnownFields(stage, path, stageProperties);
    return {
      title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }),
      description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }),
    };
  });
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  const center = optionalText(value.center, "center", { max: LIMITS.center });
  return { ...presentationText(value), ...(center !== undefined && { center }), stages };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutLoopTrack(parameters, measureText, options);
  return {
    body: React.createElement(LoopTrackBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
