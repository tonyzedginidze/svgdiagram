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
import { SculptedPropellerHubBody, layoutSculptedPropellerHub } from "./cycle-sculpted-propeller-hub.jsx";

export const id = "cycle-sculpted-propeller-hub";

const LIMITS = Object.freeze({
  stages: [5, 7],
  hubLabel: 18,
  label: 20,
  description: 76,
});

export const systemInstruction = `Show a continuous cycle of ${LIMITS.stages[0]}–${LIMITS.stages[1]} recurring stages as sculpted propeller blades radiating clockwise around a central hub medallion, with balanced numbered detail cards on the right and left. It suits operating cycles, continuous improvement wheels, customer lifecycle models, and multi-stage governance loops.
hub is an object naming the unifying core at the center: label (1–2 words, up to ${LIMITS.hubLabel} characters) and icon (a fitting Tabler icon such as tabler:award or tabler:target-arrow).
stages holds ${LIMITS.stages[0]}–${LIMITS.stages[1]} ordered stages clockwise starting from 12 o'clock. Each stage has label (short 1–2 word heading, up to ${LIMITS.label} characters), description (concise explanation, up to ${LIMITS.description} characters), and icon (a fitting Tabler icon such as tabler:flag, tabler:chart-line, tabler:search, tabler:bulb, tabler:settings, tabler:shield-check, or tabler:users-group). Stage numbers (01, 02, ...) derive automatically; do not prefix labels with numbers. Never invent metrics, dates, or percentages. ${presentationInstruction("that names the cycle or operating model")}`;

const hubSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.hubLabel },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["label", "icon"],
};

const stageSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.label },
    description: { type: "string", minLength: 1, maxLength: LIMITS.description },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["label", "description", "icon"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: hubSchema,
    stages: {
      type: "array",
      minItems: LIMITS.stages[0],
      maxItems: LIMITS.stages[1],
      items: stageSchema,
    },
  },
  required: ["hub", "stages"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.hub, "hub");
  requireKnownFields(value.hub, "hub", hubSchema.properties);
  const hub = {
    label: requiredText(value.hub.label, "hub.label", { max: LIMITS.hubLabel }),
    icon: requiredIcon(value.hub.icon, "hub.icon"),
  };
  const rawStages = requireList(value.stages, "stages", {
    min: LIMITS.stages[0],
    max: LIMITS.stages[1],
    noun: "cycle stages",
  });
  const stages = rawStages.map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageSchema.properties);
    return {
      label: requiredText(stage.label, `${field}.label`, { max: LIMITS.label }),
      description: requiredText(stage.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(stage.icon, `${field}.icon`),
    };
  });
  requireDistinctText(stages.map((stage) => stage.label), "stages.label");
  return {
    ...presentationText(value),
    hub,
    stages,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutSculptedPropellerHub(parameters, measureText, renderOptions);
  return {
    body: React.createElement(SculptedPropellerHubBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
