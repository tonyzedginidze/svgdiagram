import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { RoadPotholesBody, layoutRoadPotholes } from "./process-road-potholes-journey-friction.jsx";

export const id = "process-road-potholes-journey-friction";

const KINDS = Object.freeze(["open", "fixed"]);
const LIMITS = Object.freeze({ stages: { min: 4, max: 7 }, frictions: { min: 2, max: 6 }, name: 24, label: 56 });

export const systemInstruction = `Show a sequence of ${LIMITS.stages.min} to ${LIMITS.stages.max} ordered stages as a solid road with a signpost per stage, and the friction points where people or work drop out as potholes cut into the road, each pothole's area proportional to the share lost there; a friction point that has already been fixed is drawn as a square road patch of the same area. Use for customer journeys with drop-off points, onboarding or checkout flows, hiring pipelines with candidate withdrawal, or support journeys with abandonment.
Give the stages in order, each with a name of 1 to ${LIMITS.name} characters. Give ${LIMITS.frictions.min} to ${LIMITS.frictions.max} frictions in stage order, at most one per stage: stage repeats the exact name of the stage it sits in; label (1 to ${LIMITS.label} characters) says specifically what causes the drop-off; lossPercent is the whole percentage, from 1 to 100, of those reaching that point who drop out there, where 20 means 20%; kind is open for a friction point still losing people and fixed for one already resolved, whose lossPercent is the drop-off measured before the fix. Never invent percentages: every lossPercent comes from the request.
${presentationInstruction("that names the journey and what is lost along it")}`;

const stageProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
};

const frictionProperties = {
  stage: { type: "string", minLength: 1, maxLength: LIMITS.name },
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  lossPercent: { type: "integer", minimum: 1, maximum: 100 },
  kind: { type: "string", enum: KINDS },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["name"] },
    },
    frictions: {
      type: "array", minItems: LIMITS.frictions.min, maxItems: LIMITS.frictions.max,
      items: { type: "object", additionalProperties: false, properties: frictionProperties, required: ["stage", "label", "lossPercent", "kind"] },
    },
  },
  required: ["stages", "frictions"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Signposts", optional: true },
};

function validStage(stage, index) {
  const field = `stages[${index}]`;
  requireObject(stage, field);
  requireKnownFields(stage, field, stageProperties);
  return { name: requiredExactText(stage.name, `${field}.name`, { max: LIMITS.name }) };
}

function validFriction(friction, index) {
  const field = `frictions[${index}]`;
  requireObject(friction, field);
  requireKnownFields(friction, field, frictionProperties);
  return {
    stage: requiredExactText(friction.stage, `${field}.stage`, { max: LIMITS.name }),
    label: requiredText(friction.label, `${field}.label`, { max: LIMITS.label }),
    lossPercent: requiredNumber(friction.lossPercent, `${field}.lossPercent`, { min: 1, max: 100, integer: true }),
    kind: requireChoice(friction.kind, `${field}.kind`, KINDS),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.name), "stages[].name");
  const frictions = requireList(value.frictions, "frictions", { ...LIMITS.frictions, noun: "frictions" }).map(validFriction);
  const names = stages.map((stage) => stage.name);
  frictions.reduce((previous, friction, index) => {
    const at = names.indexOf(friction.stage);
    if (at < 0) throw new TypeError(`frictions[${index}].stage must repeat the exact name of a stage; received ${friction.stage}`);
    if (at === previous) throw new TypeError(`frictions[${index}].stage ${friction.stage} already has a friction point; give at most one per stage`);
    if (at < previous) throw new TypeError(`frictions[${index}] must follow the stage order of the frictions before it`);
    return at;
  }, -1);
  return { ...presentationText(value), stages, frictions };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRoadPotholes(parameters, measureText, options, localize);
  return { body: React.createElement(RoadPotholesBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
