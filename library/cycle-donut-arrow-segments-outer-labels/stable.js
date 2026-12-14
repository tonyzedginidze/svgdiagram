import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, requireAllOrNone, presentationInstruction, presentationText, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { DonutBody, layoutDonut } from "./cycle-donut-arrow-segments-outer-labels.jsx";

export const id = "cycle-donut-arrow-segments-outer-labels";

const LIMITS = Object.freeze({ minStages: 3, maxStages: 6, title: 32, description: 80, center: 32 });

export const systemInstruction = `Show a cycle as a ring split into arrow-shaped segments: three to six phases that repeat in a loop, where the last phase leads back to the first, such as a plan-do-check-act loop, a product or software development lifecycle, a customer lifecycle, a sales or marketing cycle, or a data lifecycle. Give three to six phases in loop order, starting from the phase the request names first or the natural starting point. For each give a short title of one to four words, an optional one-sentence description for every phase or none, and one icon id. Make every description specific and informative: use the facts the request gives and your own knowledge to fill in what it leaves out. Give center only when a short name for the whole loop helps (such as "PDCA cycle"). ${presentationInstruction("that names the cycle")} Never invent numbers or dates. Equal arrow segments show recurrence and sequence, never duration or a quantitative share.
Icons: use a Tabler icon that fits the phase (such as tabler:bulb, tabler:list-check, tabler:player-play, tabler:checklist, tabler:adjustments, tabler:chart-line). When a phase is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:github-light, thesvg-color:jira, thesvg-color:slack).`;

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
  requireList(value.stages, "stages", { min: LIMITS.minStages, max: LIMITS.maxStages, noun: "phases" });
  const center = optionalText(value.center, "center", { max: LIMITS.center });
  const stages = value.stages.map(validStage);
  requireAllOrNone(stages, "description", "stages");
  return { ...presentationText(value), ...(center !== undefined && { center }), stages };
}

export function render({ title, subtext, center, stages }, { measureText, options }) {
  const layout = layoutDonut(stages, center, measureText, options);
  return {
    body: React.createElement(DonutBody, { stages, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
