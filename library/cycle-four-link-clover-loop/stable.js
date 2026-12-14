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
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { FourLinkCloverLoopBody, layoutFourLinkCloverLoop } from "./cycle-four-link-clover-loop.jsx";

export const id = "cycle-four-link-clover-loop";

const LIMITS = Object.freeze({
  stages: 4,
  title: 24,
  description: 112,
});

export const systemInstruction = `Show a continuous four-stage cycle as four interlocking 270-degree circular annular lobes arranged in a clockwise 2x2 clover loop (top-left, top-right, bottom-right, bottom-left) with flanking callout cards. It suits continuous improvement loops (PDCA), product discovery cycles, customer lifecycles, and recurring quarterly operating cadences. stages holds exactly ${LIMITS.stages} stages in clockwise cyclic order, each with title (up to ${LIMITS.title} characters), description (concise explanation of what happens in that stage, up to ${LIMITS.description} characters), and icon (a Tabler icon such as tabler:chart-bar, tabler:bulb, tabler:clipboard-check, or tabler:settings). Stage numerals (01–04) derive automatically; do not prefix titles with numbers. Never invent metrics, percentages, or dates not in the request. ${presentationInstruction("that names the cycle")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const stageSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.title),
    description: textSchema(LIMITS.description),
    icon: textSchema(48),
  },
  required: ["title", "description", "icon"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      items: stageSchema,
      minItems: LIMITS.stages,
      maxItems: LIMITS.stages,
    },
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
  requireList(v.stages, "stages", { min: LIMITS.stages, max: LIMITS.stages, noun: "cycle stages" });
  const stages = v.stages.map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageSchema.properties);
    return {
      title: requiredText(stage.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(stage.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(stage.icon, `${field}.icon`),
    };
  });
  requireDistinctText(stages.map((s) => s.title), "stages.title");
  return {
    ...presentationText(v),
    stages,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutFourLinkCloverLoop(parameters, measureText, renderOptions);
  return {
    body: React.createElement(FourLinkCloverLoopBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
