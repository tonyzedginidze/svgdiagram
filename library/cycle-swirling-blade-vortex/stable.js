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
import { SwirlingBladeVortexBody, layoutSwirlingBladeVortex } from "./cycle-swirling-blade-vortex.jsx";

export const id = "cycle-swirling-blade-vortex";

const LIMITS = Object.freeze({
  stages: [5, 8],
  title: 24,
  description: 78,
});

export const systemInstruction = `Show a ${LIMITS.stages[0]}–${LIMITS.stages[1]} stage continuous cycle as a swirling pinwheel vortex of curved teardrop blades spiraling clockwise around an open circular center, with icons in each outer lobe, step numbers (01, 02, ...) in each tapering neck, and balanced left and right detail cards. It suits growth flywheels, recurring operational cycles, product lifecycles, and continuous improvement loops. stages holds ${LIMITS.stages[0]}–${LIMITS.stages[1]} ordered phases arranged clockwise starting top-right (01). Each stage has title (card heading, up to ${LIMITS.title} characters), description (concise explanation on the card, up to ${LIMITS.description} characters), and icon (a Tabler icon drawn inside the blade's rounded outer lobe, such as tabler:search, tabler:bulb, tabler:chart-bar, tabler:eye, tabler:target-arrow, or tabler:settings). Do not prefix titles with stage numbers. ${presentationInstruction("that names the recurring cycle or flywheel")}`;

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
  requireList(v.stages, "stages", { min: LIMITS.stages[0], max: LIMITS.stages[1], noun: "vortex stages" });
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
  requireDistinctText(stages.map((stage) => stage.title), "stages.title");
  return {
    ...presentationText(v),
    stages,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutSwirlingBladeVortex(parameters, measureText, renderOptions);
  return {
    body: React.createElement(SwirlingBladeVortexBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
