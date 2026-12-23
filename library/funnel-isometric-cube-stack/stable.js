import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  presentationInstruction,
  presentationText,
  requireAllOrNone,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { CubeFunnelBody, STAGE_COUNT, layoutCubeFunnel } from "./funnel-isometric-cube-stack.jsx";

export const id = "funnel-isometric-cube-stack";

const LIMITS = Object.freeze({ center: 28, title: 26, description: 68 });

export const systemInstruction =
  `Show a ${STAGE_COUNT}-stage qualitative funnel as five interlocking isometric cubes in a three-tier V-stack (01 and 02 across the top, 03 and 04 in the middle, 05 at the bottom apex) with a central funnel-mouth label between the top cubes, slanted numerals and icons on the cube faces, and stepped capsule wing banners carrying each stage and the converged outcome. ` +
  "Use for five-stage B2B sales funnels, recruiting pipelines, product discovery-to-launch funnels, or content conversion paths. " +
  `Give center (1 to ${LIMITS.center} characters) naming what enters the top of the funnel. ` +
  `Give exactly ${STAGE_COUNT} stages in top-to-bottom funnel order, each with a unique title of 1 to ${LIMITS.title} characters, a Tabler icon (such as tabler:magnet, tabler:list-check, tabler:presentation, tabler:file-text, tabler:award), and an optional concise description of 1 to ${LIMITS.description} characters. ` +
  `Give outcome with a unique title of 1 to ${LIMITS.title} characters naming what the funnel produces at the apex, plus an optional description of 1 to ${LIMITS.description} characters. ` +
  "Provide description for every stage and outcome, or for none of them. " +
  "Cube size and V-taper are schematic and carry no quantitative scale; never invent counts, percentages, or dates that were not supplied. " +
  presentationInstruction("that names the funnel");

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1 },
};

const outcomeProperties = {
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
      minItems: STAGE_COUNT,
      maxItems: STAGE_COUNT,
      items: {
        type: "object",
        additionalProperties: false,
        properties: stageProperties,
        required: ["title", "icon"],
      },
    },
    outcome: {
      type: "object",
      additionalProperties: false,
      properties: outcomeProperties,
      required: ["title"],
    },
  },
  required: ["center", "stages", "outcome"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Funnel", optional: true },
};

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  const description = optionalText(stage.description, `${path}.description`, { max: LIMITS.description });
  return {
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(stage.icon, `${path}.icon`),
  };
}

function validOutcome(outcome) {
  requireObject(outcome, "outcome");
  requireKnownFields(outcome, "outcome", outcomeProperties);
  const description = optionalText(outcome.description, "outcome.description", { max: LIMITS.description });
  return {
    title: requiredText(outcome.title, "outcome.title", { max: LIMITS.title }),
    ...(description !== undefined && { description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const center = requiredText(value.center, "center", { max: LIMITS.center });
  const stages = requireList(value.stages, "stages", { min: STAGE_COUNT, max: STAGE_COUNT, noun: "stages" }).map(validStage);
  const outcome = validOutcome(value.outcome);
  requireDistinctText([...stages.map((stage) => stage.title), outcome.title], "stage and outcome titles");
  requireAllOrNone([...stages, outcome], "description", "Provide description for every stage and outcome, or omit it from all of them");
  return { ...presentationText(value), center, stages, outcome };
}

export function render(parameters, { measureText, options, label }) {
  const layout = layoutCubeFunnel(parameters, measureText, options, label);
  return {
    body: React.createElement(CubeFunnelBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
