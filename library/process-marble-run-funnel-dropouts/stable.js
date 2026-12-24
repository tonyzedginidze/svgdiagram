import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { MarbleRunBody, layoutMarbleRun } from "./process-marble-run-funnel-dropouts.jsx";

export const id = "process-marble-run-funnel-dropouts";

// Marbles per track: the first stage holds at most marbles.max in one row, so the run stays one compact slide.
const LIMITS = Object.freeze({ stages: [3, 6], title: 22, unit: 16, lostLabel: 20, marbles: { min: 1, max: 24 }, markValue: 1e9 });

export const systemInstruction = `Show ${LIMITS.stages[0]} to ${LIMITS.stages[1]} stages of one cohort narrowing step by step, drawn as a wooden marble run whose sloped tracks zig-zag down a board, one track per stage holding exactly one marble per counted unit, with the units lost at every turn running off through a chute into a tray. Use it for a sign-up or checkout conversion funnel, leads through a sales pipeline, applicants through hiring rounds, or proposals through review.
Give unit, the plural noun of what is counted (such as visitors or applicants), 1 to ${LIMITS.unit} characters. Give lostLabel, 1 to ${LIMITS.lostLabel} characters, naming the units that drop out at each turn, in the request's terms (such as Dropped out or Not hired).
Give markValue, the whole number of units one marble stands for (1 when each marble is one unit). Give the stages in order, each with a distinct title of 1 to ${LIMITS.title} characters and value, the supplied whole count at that stage. Counts never increase from one stage to the next, each is a multiple of markValue, and value divided by markValue is ${LIMITS.marbles.min} to ${LIMITS.marbles.max} for every stage. Losses and conversion rates are derived. Never invent, estimate, round or rescale counts.
${presentationInstruction("that names the funnel")}`;

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  value: { type: "integer", minimum: 1, description: "Supplied whole count at this stage, a multiple of markValue." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun for what is counted, such as visitors." },
    lostLabel: { type: "string", minLength: 1, maxLength: LIMITS.lostLabel, description: "Label under each tray of units lost between stages." },
    markValue: { type: "integer", minimum: 1, maximum: LIMITS.markValue, description: "Units one marble stands for; it divides every stage value." },
    stages: {
      type: "array", minItems: LIMITS.stages[0], maxItems: LIMITS.stages[1], description: "Stages in order, counts never increasing.",
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "value"] },
    },
  },
  required: ["unit", "lostLabel", "markValue", "stages"],
};

export const options = {
  accent: { type: "color", label: "Marble accent", optional: true },
  ...Object.fromEntries(["colors", "palette", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validStage(stage, index, markValue) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  const value = requiredNumber(stage.value, `${path}.value`, { min: 1, integer: true });
  if (value % markValue) throw new TypeError(`${path}.value ${value} is not a whole number of marbles at ${markValue} per marble; choose a markValue that divides every count`);
  const marbles = value / markValue;
  if (marbles < LIMITS.marbles.min || marbles > LIMITS.marbles.max) {
    throw new TypeError(`${path}.value gives ${marbles} marbles; choose a markValue that gives ${LIMITS.marbles.min} to ${LIMITS.marbles.max} marbles per stage`);
  }
  return { title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }), value };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const markValue = requiredNumber(value.markValue, "markValue", { min: 1, max: LIMITS.markValue, integer: true });
  const stages = requireList(value.stages, "stages", { min: LIMITS.stages[0], max: LIMITS.stages[1], noun: "stages" }).map((stage, index) => validStage(stage, index, markValue));
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  stages.forEach((stage, index) => {
    if (index && stage.value > stages[index - 1].value) throw new TypeError("Stage counts must not increase from one stage to the next; preserve the supplied counts");
  });
  return {
    ...presentationText(value),
    unit: requiredText(value.unit, "unit", { max: LIMITS.unit }),
    lostLabel: requiredText(value.lostLabel, "lostLabel", { max: LIMITS.lostLabel }),
    markValue,
    stages,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMarbleRun(parameters, measureText, options, localize);
  return { body: React.createElement(MarbleRunBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
