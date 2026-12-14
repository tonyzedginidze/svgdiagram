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
  requiredText,
} from "svgdiagram-ai/kit";
import { TwistedApertureRingBody, layoutTwistedApertureRing } from "./cycle-twisted-aperture-ring.jsx";

export const id = "cycle-twisted-aperture-ring";

const LIMITS = Object.freeze({
  stages: [5, 7],
  title: 24,
  description: 84,
});

export const systemInstruction = `Show a ${LIMITS.stages[0]}–${LIMITS.stages[1]} stage continuous cycle as an N-fold twisted ribbon ring around a central polygonal aperture, with bold step numbers (01, 02, ...) on each overlapping strap and balanced left and right detail cards. It suits continuous delivery cycles, quality loops, customer lifecycles, and recurring operational flywheels. stages holds ${LIMITS.stages[0]}–${LIMITS.stages[1]} ordered phases arranged clockwise starting at the top (01). Each stage has title (card heading, up to ${LIMITS.title} characters) and description (concise explanation on the card, up to ${LIMITS.description} characters). Do not prefix titles with stage numbers. ${presentationInstruction("that names the recurring cycle")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const stageSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.title),
    description: textSchema(LIMITS.description),
  },
  required: ["title", "description"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: { type: "array", items: stageSchema, minItems: LIMITS.stages[0], maxItems: LIMITS.stages[1] },
  },
  required: ["stages"],
  additionalProperties: false,
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);
  requireList(v.stages, "stages", { min: LIMITS.stages[0], max: LIMITS.stages[1], noun: "cycle stages" });
  const stages = v.stages.map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageSchema.properties);
    return {
      title: requiredText(stage.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(stage.description, `${field}.description`, { max: LIMITS.description }),
    };
  });
  requireDistinctText(stages.map((stage) => stage.title), "stages.title");
  return {
    ...presentationText(v),
    stages,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutTwistedApertureRing(parameters, measureText, renderOptions);
  return {
    body: React.createElement(TwistedApertureRingBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
