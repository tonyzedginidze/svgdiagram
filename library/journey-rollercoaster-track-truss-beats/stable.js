import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, PILL, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { RollercoasterBody, layoutRollercoaster } from "./journey-rollercoaster-track-truss-beats.jsx";

export const id = "journey-rollercoaster-track-truss-beats";

const LIMITS = Object.freeze({ stages: { min: 4, max: 7 }, title: 24, description: 64, valueLabel: 32, currentLabel: PILL.maxLength, scoreMax: 1000 });

export const systemInstruction = `Show ${LIMITS.stages.min} to ${LIMITS.stages.max} stages of a story as a rollercoaster ride: the track passes through the stages in order from left to right, each at the height of its intensity on one scale from 0 to scoreMax, carried on a lattice truss above a ground line at 0, with a coaster car at the stage the story has reached. Use for the felt ups and downs of a journey: a product launch's momentum, a quarter's team morale, a change programme's energy, a customer's emotion through onboarding.
Give the stages in order, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what happened or is planned at that stage, and a value: the stage's intensity, a number from 0 to scoreMax taken from the request; never invent or estimate a value. Mark planned or expected stages as such in their title or description. Stages are evenly spaced, so the spacing shows order only, never elapsed time.
scoreMax is the top of the scale the request uses (such as 5, 10 or 100), at most ${LIMITS.scoreMax}. valueLabel (1 to ${LIMITS.valueLabel} characters) names what the intensity measures, such as Team confidence.
currentMarker places the car: currentStage copies exactly the title of the stage the story has reached (the last stage when the story is complete), and currentLabel (1 to ${LIMITS.currentLabel} characters) is the caption over it, such as We are here, in the request's language.
${presentationInstruction("that names the journey")}`;

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  value: { type: "number", minimum: 0, maximum: LIMITS.scoreMax },
};

const markerProperties = {
  currentStage: { type: "string", minLength: 1, maxLength: LIMITS.title },
  currentLabel: { type: "string", minLength: 1, maxLength: LIMITS.currentLabel },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "description", "value"] },
    },
    scoreMax: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.scoreMax },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    currentMarker: { type: "object", additionalProperties: false, properties: markerProperties, required: ["currentStage", "currentLabel"] },
  },
  required: ["stages", "scoreMax", "valueLabel", "currentMarker"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validStage(stage, index, scoreMax) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  return {
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }),
    value: requiredNumber(stage.value, `${path}.value`, { min: 0, max: scoreMax }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const scoreMax = requiredNumber(value.scoreMax, "scoreMax", { min: 0, max: LIMITS.scoreMax });
  if (scoreMax === 0) throw new TypeError("scoreMax must be the top of the request's scale, above 0");
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map((stage, index) => validStage(stage, index, scoreMax));
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  requireObject(value.currentMarker, "currentMarker");
  requireKnownFields(value.currentMarker, "currentMarker", markerProperties);
  const currentStage = requiredExactText(value.currentMarker.currentStage, "currentMarker.currentStage", { max: LIMITS.title });
  if (!stages.some((stage) => stage.title === currentStage)) throw new TypeError("currentMarker.currentStage must be the exact title of one supplied stage");
  return {
    ...presentationText(value),
    stages,
    scoreMax,
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    currentMarker: { currentStage, currentLabel: requiredText(value.currentMarker.currentLabel, "currentMarker.currentLabel", { max: LIMITS.currentLabel }) },
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRollercoaster(parameters, measureText, options, localize);
  return { body: React.createElement(RollercoasterBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
