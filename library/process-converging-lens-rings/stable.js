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
import { ConvergingLensRingsBody, layoutConvergingLensRings } from "./process-converging-lens-rings.jsx";

export const id = "process-converging-lens-rings";

const LIMITS = Object.freeze({
  stages: 3,
  gates: 2,
  stageLabel: 18,
  stageTitle: 26,
  stageDescription: 96,
  gateLabel: 20,
  gateDescription: 92,
});

export const systemInstruction = `Show a three-stage process bridged by two convergence gates as three open circular rings separated by opposing biconvex optical lenses, with aligned stage detail cards below. It suits discovery-build-scale pipelines, input-transform-output architectures, and gated delivery workflows.
stages holds exactly ${LIMITS.stages} ordered stages from left to right. Each stage has label (short 1–2 word heading drawn inside the ring, up to ${LIMITS.stageLabel} characters), title (full stage heading on the detail card below, up to ${LIMITS.stageTitle} characters), and description (concise stage explanation, up to ${LIMITS.stageDescription} characters).
gates holds exactly ${LIMITS.gates} transition gates sitting between stages 1–2 and stages 2–3. Each gate has label (short gate name, up to ${LIMITS.gateLabel} characters), description (concise transition or convergence explanation, up to ${LIMITS.gateDescription} characters), left (object with icon for the outgoing left lens), and right (object with icon for the incoming right lens), using fitting Tabler icons such as tabler:bulb, tabler:database, tabler:clock, or tabler:target-arrow. Stage numbers (01–03) derive automatically; do not prefix labels or titles with numbers. Never invent metrics, dates, or percentages. ${presentationInstruction("that names the process or pipeline")}`;

const stageSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.stageLabel },
    title: { type: "string", minLength: 1, maxLength: LIMITS.stageTitle },
    description: { type: "string", minLength: 1, maxLength: LIMITS.stageDescription },
  },
  required: ["label", "title", "description"],
};

const lensIconSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["icon"],
};

const gateSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.gateLabel },
    description: { type: "string", minLength: 1, maxLength: LIMITS.gateDescription },
    left: lensIconSchema,
    right: lensIconSchema,
  },
  required: ["label", "description", "left", "right"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: LIMITS.stages,
      maxItems: LIMITS.stages,
      items: stageSchema,
    },
    gates: {
      type: "array",
      minItems: LIMITS.gates,
      maxItems: LIMITS.gates,
      items: gateSchema,
    },
  },
  required: ["stages", "gates"],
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
    min: LIMITS.stages,
    max: LIMITS.stages,
    noun: "process stages",
  });
  const stages = rawStages.map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageSchema.properties);
    return {
      label: requiredText(stage.label, `${field}.label`, { max: LIMITS.stageLabel }),
      title: requiredText(stage.title, `${field}.title`, { max: LIMITS.stageTitle }),
      description: requiredText(stage.description, `${field}.description`, { max: LIMITS.stageDescription }),
    };
  });
  requireDistinctText(stages.map((stage) => stage.title), "stages.title");

  const rawGates = requireList(value.gates, "gates", {
    min: LIMITS.gates,
    max: LIMITS.gates,
    noun: "convergence gates",
  });
  const gates = rawGates.map((gate, index) => {
    const field = `gates[${index}]`;
    requireObject(gate, field);
    requireKnownFields(gate, field, gateSchema.properties);
    requireObject(gate.left, `${field}.left`);
    requireKnownFields(gate.left, `${field}.left`, lensIconSchema.properties);
    requireObject(gate.right, `${field}.right`);
    requireKnownFields(gate.right, `${field}.right`, lensIconSchema.properties);
    return {
      label: requiredText(gate.label, `${field}.label`, { max: LIMITS.gateLabel }),
      description: requiredText(gate.description, `${field}.description`, { max: LIMITS.gateDescription }),
      left: { icon: requiredIcon(gate.left.icon, `${field}.left.icon`) },
      right: { icon: requiredIcon(gate.right.icon, `${field}.right.icon`) },
    };
  });
  requireDistinctText(gates.map((gate) => gate.label), "gates.label");

  return {
    ...presentationText(value),
    stages,
    gates,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutConvergingLensRings(parameters, measureText, renderOptions);
  return {
    body: React.createElement(ConvergingLensRingsBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
