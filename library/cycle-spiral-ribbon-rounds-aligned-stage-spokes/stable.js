import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText,
  requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { SpiralBody, layoutSpiral } from "./cycle-spiral-ribbon-rounds-aligned-stage-spokes.jsx";

export const id = "cycle-spiral-ribbon-rounds-aligned-stage-spokes";

const LIMITS = Object.freeze({ stages: [3, 6], rounds: [2, 4], stageTitle: 18, roundTitle: 26, roundDescription: 64, center: 24, outcome: 28 });

export const systemInstruction = `Show a cycle that repeats in rounds, each round reaching further than the last, drawn as one spiral: every full turn is one round, and the same stages recur on every turn. Suits product releases that rerun the same build-and-learn loop at a growing scale, a learning progression that revisits the same skills at a deeper level, or an account expansion that repeats the same sales motion with a larger team.
Give three to six stages in cycle order, each with a short title of one to three words (1–18 characters) and one icon id; every round passes through every stage in this order. Give two to four rounds in order, each with a title of 1–26 characters naming that pass (such as "Pilot with one team"), and an optional description of 1–64 characters for every round or none, saying what that pass covers. Give center only when a short name for the repeated loop helps (1–24 characters). Give outcome only when the request names where the rounds lead, as a title of 1–28 characters. Never invent numbers, dates or scale. Equal spacing shows order and recurrence, not duration.
${presentationInstruction("that names the cycle")}
Icons: use a Tabler icon that fits the stage (such as tabler:bulb, tabler:hammer, tabler:rocket, tabler:chart-line, tabler:message-circle). When a stage is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants.`;

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.stageTitle },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};
const roundProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.roundTitle },
  description: { type: "string", minLength: 1, maxLength: LIMITS.roundDescription },
};
const outcomeProperties = { title: { type: "string", minLength: 1, maxLength: LIMITS.outcome } };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: { type: "string", minLength: 1, maxLength: LIMITS.center },
    stages: {
      type: "array",
      minItems: LIMITS.stages[0],
      maxItems: LIMITS.stages[1],
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "icon"] },
    },
    rounds: {
      type: "array",
      minItems: LIMITS.rounds[0],
      maxItems: LIMITS.rounds[1],
      items: { type: "object", additionalProperties: false, properties: roundProperties, required: ["title"] },
    },
    outcome: { type: "object", additionalProperties: false, properties: outcomeProperties, required: ["title"] },
  },
  required: ["stages", "rounds"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Accent", optional: true },
};

function validStage(stage, index) {
  const field = `stages[${index}]`;
  requireKnownFields(stage, field, stageProperties);
  return {
    title: requiredText(stage.title, `${field}.title`, { max: LIMITS.stageTitle }),
    icon: requiredIcon(stage.icon, `${field}.icon`),
  };
}

function validRound(round, index) {
  const field = `rounds[${index}]`;
  requireKnownFields(round, field, roundProperties);
  const description = optionalText(round.description, `${field}.description`, { max: LIMITS.roundDescription });
  return {
    title: requiredText(round.title, `${field}.title`, { max: LIMITS.roundTitle }),
    ...(description !== undefined && { description }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { min: LIMITS.stages[0], max: LIMITS.stages[1], noun: "stages" }).map(validStage);
  const rounds = requireList(value.rounds, "rounds", { min: LIMITS.rounds[0], max: LIMITS.rounds[1], noun: "rounds" }).map(validRound);
  requireDistinctText(stages.map((stage) => stage.title), "stages[].title");
  requireDistinctText(rounds.map((round) => round.title), "rounds[].title");
  requireAllOrNone(rounds, "description", "rounds");
  const center = optionalText(value.center, "center", { max: LIMITS.center });
  let outcome;
  if (value.outcome !== undefined) {
    requireKnownFields(requireObject(value.outcome, "outcome"), "outcome", outcomeProperties);
    outcome = { title: requiredText(value.outcome.title, "outcome.title", { max: LIMITS.outcome }) };
  }
  return { ...presentationText(value), ...(center !== undefined && { center }), stages, rounds, ...(outcome && { outcome }) };
}

export function render({ title, subtext, center, stages, rounds, outcome }, { measureText, options }) {
  const layout = layoutSpiral({ center, stages, rounds, outcome }, measureText, options);
  return {
    body: React.createElement(SpiralBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
