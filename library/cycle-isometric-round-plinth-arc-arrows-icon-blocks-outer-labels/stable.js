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
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { RoundPlinthBody, layoutRoundPlinth } from "./cycle-isometric-round-plinth-arc-arrows-icon-blocks-outer-labels.jsx";

export const id = "cycle-isometric-round-plinth-arc-arrows-icon-blocks-outer-labels";

const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, title: 28, description: 72, center: 28 });

export const systemInstruction =
  `Show a cycle: ${LIMITS.stages.min} to ${LIMITS.stages.max} stages that repeat in a loop, where the last stage leads back to the first, drawn as equal blocks standing around a round plinth with arc arrows from each stage to the next. ` +
  "Suits plan-do-check-act and build-measure-learn loops, sales and account cycles, quarterly planning, release and content cycles, and feedback or improvement loops. " +
  "Give the stages in loop order, starting from the stage the request names first or the natural starting point. " +
  `Each stage has a title up to ${LIMITS.title} characters of one to four words, an optional description up to ${LIMITS.description} characters for every stage or for none, saying specifically what that stage does or produces, and one icon id. ` +
  "Use the facts the request gives and your own knowledge to make the descriptions specific and informative. " +
  `Give center, up to ${LIMITS.center} characters, only when a short name for the whole loop helps (such as "Continuous improvement"). ` +
  "Equal block spacing shows order and recurrence, never duration, effort or a quantitative share; never invent numbers or dates. " +
  presentationInstruction("that names the cycle") +
  " Icons: use a Tabler icon that fits the stage (such as tabler:bulb, tabler:pencil, tabler:code, tabler:rocket, tabler:chart-line, tabler:refresh). When a stage is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:github-light, thesvg-color:figma, thesvg-color:slack).";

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
      minItems: LIMITS.stages.min,
      maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "icon"] },
    },
  },
  required: ["stages"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireKnownFields(stage, path, stageProperties);
  const description = optionalText(stage.description, `${path}.description`, { max: LIMITS.description });
  return {
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(stage.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireAllOrNone(stages, "description", "Give a description for every stage or for none");
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  const center = optionalText(value.center, "center", { max: LIMITS.center });
  return { ...presentationText(value), ...(center !== undefined && { center }), stages };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutRoundPlinth(parameters, measureText, options);
  return {
    body: React.createElement(RoundPlinthBody, { stages: parameters.stages, layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
