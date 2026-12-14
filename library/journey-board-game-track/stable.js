import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { BoardGameTrackBody, layoutBoardGameTrack } from "./journey-board-game-track.jsx";

export const id = "journey-board-game-track";

const LIMITS = Object.freeze({ steps: { min: 6, max: 12 }, title: 20, goal: 24, flagLabel: 20, currentLabel: 16 });

export const systemInstruction =
  `Show a path of ${LIMITS.steps.min} to ${LIMITS.steps.max} steps as a raised board-game track that snakes across a board in rows from a start pad to a finish pad, one tile per step, the U-turns made of curved tiles. ` +
  "Suits onboarding and certification programmes, customer adoption paths, training curricula, implementation plans and career progressions, where people move through the steps in order. " +
  "Give the steps in the order they are taken. " +
  `Each step has a title of 1 to ${LIMITS.title} characters, two or three words. Optionally set flagged to true on the steps the request marks as milestones, reviews or checkpoints, and then give flagLabel, 1 to ${LIMITS.flagLabel} characters, naming what the flag marks (such as Milestone or Review); never flag steps the request does not single out. ` +
  `Give goal, 1 to ${LIMITS.goal} characters, naming the outcome reached at the finish (such as Fully ramped or Certified). ` +
  `Only when the request says where someone currently is, give focusLabel as that step's exact title and currentLabel, 1 to ${LIMITS.currentLabel} characters, naming the marker (such as You are here); give both or neither. ` +
  "Equal tiles show order only, never duration or effort; never invent numbers, dates or durations. " +
  presentationInstruction("that names the path or programme");

const stepProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  flagged: { type: "boolean", description: "True when the request marks this step as a milestone, review or checkpoint; omit otherwise." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    goal: { type: "string", minLength: 1, maxLength: LIMITS.goal },
    flagLabel: { type: "string", minLength: 1, maxLength: LIMITS.flagLabel, description: "What the flag on flagged steps means. Give it exactly when some step is flagged." },
    focusLabel: { type: "string", minLength: 1, maxLength: LIMITS.title, description: "The exact title of the step someone is currently on. Give it with currentLabel or not at all." },
    currentLabel: { type: "string", minLength: 1, maxLength: LIMITS.currentLabel, description: "The words on the marker standing on the current step, such as You are here." },
    steps: {
      type: "array",
      minItems: LIMITS.steps.min,
      maxItems: LIMITS.steps.max,
      items: { type: "object", additionalProperties: false, properties: stepProperties, required: ["title"] },
    },
  },
  required: ["goal", "steps"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function validStep(step, index) {
  const path = `steps[${index}]`;
  requireObject(step, path);
  requireKnownFields(step, path, stepProperties);
  if (step.flagged !== undefined && typeof step.flagged !== "boolean") throw new TypeError(`${path}.flagged must be true or false`);
  return {
    title: requiredText(step.title, `${path}.title`, { max: LIMITS.title }),
    ...(step.flagged !== undefined && { flagged: step.flagged }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map((step) => step.title), "step titles");
  const goal = requiredText(value.goal, "goal", { max: LIMITS.goal });
  const anyFlagged = steps.some((step) => step.flagged === true);
  if (anyFlagged && value.flagLabel === undefined) throw new TypeError("flagLabel is required when a step is flagged");
  if (!anyFlagged && value.flagLabel !== undefined) throw new TypeError("flagLabel is given only when a step is flagged");
  const flagLabel = value.flagLabel === undefined ? undefined : requiredText(value.flagLabel, "flagLabel", { max: LIMITS.flagLabel });
  if ((value.focusLabel === undefined) !== (value.currentLabel === undefined)) throw new TypeError("focusLabel and currentLabel are given together or not at all");
  const focusLabel = value.focusLabel === undefined ? undefined : requiredExactText(value.focusLabel, "focusLabel", { max: LIMITS.title });
  if (focusLabel !== undefined && !steps.some((step) => step.title === focusLabel)) throw new TypeError("focusLabel must be the exact title of one step");
  const currentLabel = value.currentLabel === undefined ? undefined : requiredText(value.currentLabel, "currentLabel", { max: LIMITS.currentLabel });
  return {
    ...presentationText(value),
    goal,
    ...(flagLabel !== undefined && { flagLabel }),
    ...(focusLabel !== undefined && { focusLabel, currentLabel }),
    steps,
  };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutBoardGameTrack(parameters, measureText, options);
  return {
    body: React.createElement(BoardGameTrackBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
