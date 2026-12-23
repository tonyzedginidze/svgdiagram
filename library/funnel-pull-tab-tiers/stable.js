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
import { PullTabFunnelBody, layoutPullTabFunnel } from "./funnel-pull-tab-tiers.jsx";

export const id = "funnel-pull-tab-tiers";

const LIMITS = Object.freeze({
  stages: [3, 5],
  label: 24,
  description: 96,
  value: 16,
});

export const systemInstruction = `Show a schematic narrowing funnel of ${LIMITS.stages[0]}–${LIMITS.stages[1]} stages as stacked tapered trapezoid tiers with integrated alternating left/right horizontal pull-tab arms and punched eyelets, stage icons centered inside each tier, stage titles tucked beneath each pull-tab, and stage descriptions aligned on the opposite side. It suits sales pipelines, hiring funnels, marketing conversion stages, and progressive filtering workflows.
stages holds ${LIMITS.stages[0]}–${LIMITS.stages[1]} ordered stages from top (broadest) to bottom (narrowest). Each stage has label (short 1–3 word stage heading, up to ${LIMITS.label} characters), description (concise explanation, up to ${LIMITS.description} characters), icon (a fitting Tabler icon such as tabler:rocket, tabler:users, tabler:puzzle, tabler:bulb, or tabler:trophy), and optional value (a short metric or rate as written, such as "12,400" or "24%", up to ${LIMITS.value} characters, supplied only when given in the request). Supply value on every stage or on none. Stage numbers (01, 02, ...) derive automatically; do not prefix labels with numbers. Never invent numbers, rates, or metrics. ${presentationInstruction("that names the funnel or pipeline")}`;

const stageSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.label },
    description: { type: "string", minLength: 1, maxLength: LIMITS.description },
    icon: { type: "string", minLength: 1, maxLength: 64 },
    value: { type: "string", minLength: 1, maxLength: LIMITS.value },
  },
  required: ["label", "description", "icon"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: LIMITS.stages[0],
      maxItems: LIMITS.stages[1],
      items: stageSchema,
    },
  },
  required: ["stages"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rawStages = requireList(value.stages, "stages", {
    min: LIMITS.stages[0],
    max: LIMITS.stages[1],
    noun: "funnel stages",
  });
  const stages = rawStages.map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageSchema.properties);
    const out = {
      label: requiredText(stage.label, `${field}.label`, { max: LIMITS.label }),
      description: requiredText(stage.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(stage.icon, `${field}.icon`),
    };
    const metric = optionalText(stage.value, `${field}.value`, { max: LIMITS.value });
    if (metric !== undefined) out.value = metric;
    return out;
  });
  requireAllOrNone(stages, "value", "stages[].value must be supplied for every stage or for none");
  requireDistinctText(stages.map((s) => s.label), "stages.label");
  return {
    ...presentationText(value),
    stages,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label }) {
  const layout = layoutPullTabFunnel(parameters, measureText, renderOptions, label);
  return {
    body: React.createElement(PullTabFunnelBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
