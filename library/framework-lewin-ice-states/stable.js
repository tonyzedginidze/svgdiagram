import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { LEWIN_STAGES, LewinIceBody, layoutLewinIce } from "./framework-lewin-ice-states.jsx";

export const id = "framework-lewin-ice-states";

const LIMITS = Object.freeze({ description: 48, points: { min: 2, max: 3 }, point: 32, stageName: 12 });

export const systemInstruction = `Show Kurt Lewin's three-stage change model as three projected ice solids on one floor: the established way as a solid block starting to drip (Unfreeze), the same ice slumped into a pool while it moves (Change), and the ice refrozen into a new shape (Refreeze), each phase's goal and key actions listed on the floor below its solid. Use for any change that loosens an established way of working, moves it and then fixes the new way in place: an operating-model redesign, a reorganisation, a system migration, a culture change or a new sales process.
Give stages: exactly ${LEWIN_STAGES.length}, in the order Unfreeze, Change, Refreeze. Each has description, 1 to ${LIMITS.description} characters, the specific goal of that phase in this change, and points, ${LIMITS.points.min} to ${LIMITS.points.max} key actions or measures of 1 to ${LIMITS.point} characters each, specific to the request. The shapes are schematic and show the phase, never progress or amounts; take any figures in the points from the request and never invent them.
Only when the request is in another language than English, give stageNames: exactly ${LEWIN_STAGES.length} distinct translated names of Unfreeze, Change and Refreeze, in that order, 1 to ${LIMITS.stageName} characters each.
${presentationInstruction("that names the change")}`;

const stageProperties = {
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  points: {
    type: "array",
    minItems: LIMITS.points.min,
    maxItems: LIMITS.points.max,
    items: { type: "string", minLength: 1, maxLength: LIMITS.point },
  },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: LEWIN_STAGES.length,
      maxItems: LEWIN_STAGES.length,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["description", "points"] },
    },
    stageNames: { type: "array", minItems: LEWIN_STAGES.length, maxItems: LEWIN_STAGES.length, items: { type: "string", minLength: 1, maxLength: LIMITS.stageName } },
  },
  required: ["stages"],
};

export const options = Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  const points = requireList(stage.points, `${path}.points`, { ...LIMITS.points, noun: "points" })
    .map((point, at) => requiredText(point, `${path}.points[${at}]`, { max: LIMITS.point }));
  return { description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }), points };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { min: LEWIN_STAGES.length, max: LEWIN_STAGES.length, noun: "stages" }).map(validStage);
  let stageNames;
  if (value.stageNames !== undefined) {
    stageNames = requireList(value.stageNames, "stageNames", { min: LEWIN_STAGES.length, max: LEWIN_STAGES.length, noun: "stage names" })
      .map((name, index) => requiredText(name, `stageNames[${index}]`, { max: LIMITS.stageName }));
    requireDistinctText(stageNames, "stageNames");
  }
  return { ...presentationText(value), stages, ...(stageNames && { stageNames }) };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutLewinIce(parameters, measureText, options, localize);
  return { body: React.createElement(LewinIceBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
