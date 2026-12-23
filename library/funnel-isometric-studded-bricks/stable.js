import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  NODE_ICON_INSTRUCTION,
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
import {
  IsometricStuddedBricksBody,
  layoutIsometricStuddedBricks,
} from "./funnel-isometric-studded-bricks.jsx";

export const id = "funnel-isometric-studded-bricks";

const LIMITS = Object.freeze({
  stages: [3, 5],
  title: 26,
  description: 82,
});

const STAGE_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show a ${LIMITS.stages[0]}–${LIMITS.stages[1]} stage funnel as a V-shaped stack of 3D isometric studded building blocks narrowing from a wide top pair down to a single bottom output block, with stepped stage callouts on the left. It suits sales pipelines, hiring funnels, product discovery filtering, and staged conversion processes. stages holds ${LIMITS.stages[0]}–${LIMITS.stages[1]} ordered stages from top (broadest entry) to bottom (final output), each with title (1 to ${LIMITS.title} characters), description (1 to ${LIMITS.description} characters), and icon. ${NODE_ICON_INSTRUCTION} Stage numbers (01, 02, ...) derive automatically; do not prefix titles with numbers. Never invent numbers, dates, or conversion percentages not in the request. ${presentationInstruction("that names the funnel")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: LIMITS.stages[0],
      maxItems: LIMITS.stages[1],
      items: {
        type: "object",
        additionalProperties: false,
        properties: STAGE_FIELDS,
        required: ["title", "description", "icon"],
      },
    },
  },
  required: ["stages"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
  accent: { type: "color", label: "Accent", optional: true },
};

function validStage(stage, index) {
  const field = `stages[${index}]`;
  requireObject(stage, field);
  requireKnownFields(stage, field, STAGE_FIELDS);
  return {
    title: requiredText(stage.title, `${field}.title`, { max: LIMITS.title }),
    description: requiredText(stage.description, `${field}.description`, { max: LIMITS.description }),
    icon: requiredIcon(stage.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", {
    min: LIMITS.stages[0],
    max: LIMITS.stages[1],
    noun: "funnel stages",
  }).map(validStage);
  requireDistinctText(stages.map((s) => s.title), "stages.title");
  return { ...presentationText(value), stages };
}

export function render({ title, subtext, stages }, { measureText, options: renderOptions, label }) {
  const layout = layoutIsometricStuddedBricks(stages, measureText, renderOptions, label);
  return {
    body: React.createElement(IsometricStuddedBricksBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
