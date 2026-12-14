import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { NumberedRingBody, layoutNumberedRing } from "./cycle-numbered-ring-side-cards.jsx";

export const id = "cycle-numbered-ring-side-cards";

const LIMITS = Object.freeze({ minStages: 3, maxStages: 8, title: 36, description: 90, center: 40 });

export const systemInstruction = `Show a numbered cycle: three to eight steps that repeat in a loop, where the last step leads back to the first, each step explained on its own card, such as an operating rhythm, a sprint or release cycle, a customer success loop, an incident management loop, a budgeting cycle, or a learning loop.
Give three to eight stages in loop order, with titles up to 36 characters, optional descriptions up to 90 characters, and registered icon ids up to 64 characters, starting from the step the request names first or the natural starting point. For each give a short title of a few words, an optional one- or two-sentence description, and one icon id. Make every description specific and informative: use the facts the request gives and your own knowledge to fill in what it leaves out. Give center of at most 40 characters only when a short name for the whole loop helps (such as "Two-week sprint"). ${presentationInstruction("that names the cycle")} Never invent numbers, dates, or durations.
Icons: use a Tabler icon that fits the step (such as tabler:calendar-event, tabler:list-check, tabler:code, tabler:users, tabler:message-circle, tabler:chart-line). When a step is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:jira, thesvg-color:github-light, thesvg-color:slack).`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: { type: "string", maxLength: LIMITS.center },
    stages: {
      type: "array",
      minItems: LIMITS.minStages,
      maxItems: LIMITS.maxStages,
      items: {
        type: "object",
        properties: {
          title: { type: "string", maxLength: LIMITS.title },
          description: { type: "string", maxLength: LIMITS.description },
          icon: { type: "string", maxLength: 64 },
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
  requireList(value.stages, "stages", { min: LIMITS.minStages, max: LIMITS.maxStages, noun: "steps" });
  const center = optionalText(value.center, "center", { max: LIMITS.center });
  return { ...presentationText(value), ...(center !== undefined && { center }), stages: value.stages.map(validStage) };
}

export function render({ title, subtext, center, stages }, { measureText, options }) {
  const layout = layoutNumberedRing(stages, center, measureText, options);
  return {
    body: React.createElement(NumberedRingBody, { stages, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
