import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, requireAllOrNone, presentationInstruction, presentationText, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { RingBody, layoutRing } from "./cycle-ring-icon-nodes-outer-labels.jsx";

export const id = "cycle-ring-icon-nodes-outer-labels";

const LIMITS = Object.freeze({ minStages: 3, maxStages: 8, title: 32, description: 80, center: 32 });

export const systemInstruction = `Show a cycle: stages that repeat in a loop, where the last stage leads back to the first, such as a product lifecycle, a customer lifecycle, a continuous improvement loop (plan, do, check, act), a content or release cycle, or a feedback loop. Give three to eight stages in loop order, starting from the stage the request names first or the natural starting point. For each give a short title of one to four words, an optional one-sentence description for every stage or none, and one icon id. Make every description specific and informative: use the facts the request gives and your own knowledge to fill in what it leaves out. Give center only when a short name for the whole loop helps (such as "Customer lifecycle"). ${presentationInstruction("that names the cycle")} Never invent numbers or dates. Equal node spacing expresses recurrence and sequence, never duration or a quantitative share.
Icons: use a Tabler icon that fits the stage (such as tabler:bulb, tabler:pencil, tabler:code, tabler:rocket, tabler:chart-line, tabler:refresh). When a stage is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:github-light, thesvg-color:figma, thesvg-color:slack).`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: { type: "string", minLength: 1, maxLength: LIMITS.center },
    stages: {
      type: "array",
      minItems: LIMITS.minStages,
      maxItems: LIMITS.maxStages,
      items: {
        type: "object",
        properties: {
          title: { type: "string", minLength: 1, maxLength: LIMITS.title },
          description: { type: "string", minLength: 1, maxLength: LIMITS.description },
          icon: { type: "string", minLength: 1, maxLength: 64 },
        },
        required: ["title", "icon"],
      },
    },
  },
  required: ["stages"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validStage(stage, index) {
  const field = `stages[${index}]`;
  requireObject(stage, field);
  const description = optionalText(stage.description, `${field}.description`, { max: LIMITS.description });
  return {
    title: requiredText(stage.title, `${field}.title`, { max: LIMITS.title }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(stage.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.stages, "stages", { min: LIMITS.minStages, max: LIMITS.maxStages, noun: "stages" });
  const center = optionalText(value.center, "center", { max: LIMITS.center });
  const stages = value.stages.map(validStage);
  requireAllOrNone(stages, "description", "stages");
  return { ...presentationText(value), ...(center !== undefined && { center }), stages };
}

export function render({ title, subtext, center, stages }, { measureText, options }) {
  const layout = layoutRing(stages, center, measureText, options);
  return {
    body: React.createElement(RingBody, { stages, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
