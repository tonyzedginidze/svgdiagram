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
  requiredExactText,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import {
  CoiledPillarRibbonBody,
  layoutCoiledPillarRibbon,
} from "./process-coiled-pillar-ribbon.jsx";

export const id = "process-coiled-pillar-ribbon";

const LIMITS = Object.freeze({
  stages: [3, 4],
  stageName: 26,
  stageDescription: 130,
  stepLabel: 24,
  stepDescription: 96,
});

export const systemInstruction = `Show a continuous coiled serpentine process wrapping around a vertical central pillar across ${LIMITS.stages[0]}–${LIMITS.stages[1]} ordered stages, where each stage has a horizontal front ribbon strap, a summary bay on the pillar face beneath it, and exactly 2 flanking execution steps (one on the left coil turn, one on the right coil turn). It suits product lifecycles, delivery playbooks, operational rollouts, and governance frameworks.
stages holds ${LIMITS.stages[0]}–${LIMITS.stages[1]} ordered stages from top to bottom. Each stage has name (short 1–3 word stage heading on the front strap, up to ${LIMITS.stageName} characters) and description (concise summary set on the dark central pillar bay below the strap, up to ${LIMITS.stageDescription} characters).
steps holds exactly 2 steps per stage (6 steps for 3 stages, 8 steps for 4 stages), ordered along the serpentine flow. Each step has stage (exact name of the stage it belongs to), label (short heading, up to ${LIMITS.stepLabel} characters), description (concise explanation, up to ${LIMITS.stepDescription} characters), and icon (a fitting Tabler icon such as tabler:bulb, tabler:database, tabler:target, tabler:settings, tabler:hourglass, or tabler:chart-bar). Never invent numbers, dates, or metrics. ${presentationInstruction("that names the process or lifecycle")}`;

const stageSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    name: { type: "string", minLength: 1, maxLength: LIMITS.stageName },
    description: { type: "string", minLength: 1, maxLength: LIMITS.stageDescription },
  },
  required: ["name", "description"],
};

const stepSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    stage: { type: "string", minLength: 1, maxLength: LIMITS.stageName },
    label: { type: "string", minLength: 1, maxLength: LIMITS.stepLabel },
    description: { type: "string", minLength: 1, maxLength: LIMITS.stepDescription },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["stage", "label", "description", "icon"],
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
    steps: {
      type: "array",
      minItems: LIMITS.stages[0] * 2,
      maxItems: LIMITS.stages[1] * 2,
      items: stepSchema,
    },
  },
  required: ["stages", "steps"],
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
    noun: "coiled ribbon stages",
  });
  const stages = rawStages.map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageSchema.properties);
    return {
      name: requiredText(stage.name, `${field}.name`, { max: LIMITS.stageName }),
      description: requiredText(stage.description, `${field}.description`, { max: LIMITS.stageDescription }),
    };
  });
  requireDistinctText(stages.map((s) => s.name), "stages.name");
  const stageNames = new Set(stages.map((s) => s.name));

  const expectedSteps = stages.length * 2;
  const rawSteps = requireList(value.steps, "steps", {
    min: expectedSteps,
    max: expectedSteps,
    noun: "coiled ribbon steps",
  });
  const countsByStage = new Map(stages.map((s) => [s.name, 0]));
  const steps = rawSteps.map((step, index) => {
    const field = `steps[${index}]`;
    requireObject(step, field);
    requireKnownFields(step, field, stepSchema.properties);
    const stageRef = requiredExactText(step.stage, `${field}.stage`, { max: LIMITS.stageName });
    if (!stageNames.has(stageRef)) {
      throw new TypeError(`${field}.stage (${JSON.stringify(stageRef)}) does not match any stage name`);
    }
    countsByStage.set(stageRef, countsByStage.get(stageRef) + 1);
    return {
      stage: stageRef,
      label: requiredText(step.label, `${field}.label`, { max: LIMITS.stepLabel }),
      description: requiredText(step.description, `${field}.description`, { max: LIMITS.stepDescription }),
      icon: requiredIcon(step.icon, `${field}.icon`),
    };
  });
  for (const [name, count] of countsByStage) {
    if (count !== 2) {
      throw new TypeError(`stage ${JSON.stringify(name)} must have exactly 2 steps (got ${count})`);
    }
  }
  requireDistinctText(steps.map((s) => s.label), "steps.label");

  return {
    ...presentationText(value),
    stages,
    steps,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutCoiledPillarRibbon(parameters, measureText, renderOptions);
  return {
    body: React.createElement(CoiledPillarRibbonBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
