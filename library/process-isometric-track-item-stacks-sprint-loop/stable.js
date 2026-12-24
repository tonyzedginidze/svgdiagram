import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredExactText,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { TrackItemStacksBody, layoutTrackItemStacks } from "./process-isometric-track-item-stacks-sprint-loop.jsx";

export const id = "process-isometric-track-item-stacks-sprint-loop";

const LIMITS = Object.freeze({ stages: { min: 3, max: 5 }, title: 22, description: 64, unit: 20, repeatLabel: 28, markValue: 1e9, slabs: 12 });

export const systemInstruction = `Show a flow of items through ${LIMITS.stages.min} to ${LIMITS.stages.max} stages as stacks of flat slabs riding a solid track from left to right, one slab per fixed number of items and a thinner slab for the remainder, with a glass pane and a looping arrow over the one stage that runs in repeated cycles. Use for any flow with real item counts and one repeating stage: scrum backlogs through a sprint to released work, a sales pipeline with weekly deal reviews, a hiring pipeline with interview rounds, a content queue with editing passes.
Give unit, the plural noun for the items (1 to ${LIMITS.unit} characters, such as stories, deals or candidates); markValue, the whole number of items one slab stands for, chosen so every stage needs at most ${LIMITS.slabs} slabs; stages in flow order, each with a title of 1 to ${LIMITS.title} characters, count, the supplied whole number of items at that stage, and a description of 1 to ${LIMITS.description} characters saying specifically what happens to items there; repeatStage, the exact title of the one stage that repeats; repeatLabel, how it repeats (1 to ${LIMITS.repeatLabel} characters, such as Two-week sprints or Weekly review). Use only supplied counts; never invent, estimate or round them. Equal spacing between stages shows order only, and the loop and pane are schematic.
${presentationInstruction("that names the flow")}`;

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  count: { type: "integer", minimum: 1, description: "Supplied whole number of items at this stage." },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun for the items." },
    markValue: { type: "integer", minimum: 1, maximum: LIMITS.markValue, description: `Items one slab stands for, so that every stage needs at most ${LIMITS.slabs} slabs.` },
    stages: { type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max, items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "count", "description"] } },
    repeatStage: { type: "string", minLength: 1, maxLength: LIMITS.title, description: "Exact title of the stage that repeats." },
    repeatLabel: { type: "string", minLength: 1, maxLength: LIMITS.repeatLabel, description: "How the repeating stage repeats." },
  },
  required: ["unit", "markValue", "stages", "repeatStage", "repeatLabel"],
};

export const options = {
  accent: { type: "color", label: "Slab and loop accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validStage(stage, index, markValue) {
  const path = `stages[${index}]`;
  requireKnownFields(stage, path, stageProperties);
  const count = requiredNumber(stage.count, `${path}.count`, { min: 1, integer: true });
  const slabs = Math.ceil(count / markValue);
  if (slabs > LIMITS.slabs) throw new TypeError(`${path}.count ${count} needs ${slabs} slabs at ${markValue} per slab; choose a markValue that gives at most ${LIMITS.slabs}`);
  return {
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }), count, description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const markValue = requiredNumber(value.markValue, "markValue", { min: 1, max: LIMITS.markValue, integer: true });
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map((stage, index) => validStage(stage, index, markValue));
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  const repeatStage = requiredExactText(value.repeatStage, "repeatStage", { max: LIMITS.title });
  if (!stages.some((stage) => stage.title === repeatStage)) throw new TypeError(`repeatStage ${JSON.stringify(repeatStage)} must be the exact title of one stage`);
  return {
    ...presentationText(value),
    unit: requiredText(value.unit, "unit", { max: LIMITS.unit }), markValue, stages, repeatStage, repeatLabel: requiredText(value.repeatLabel, "repeatLabel", { max: LIMITS.repeatLabel }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTrackItemStacks(parameters, measureText, options, localize);
  return { body: React.createElement(TrackItemStacksBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
