import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { OpposingSpiralLoopsBody, layoutOpposingSpiralLoops } from "./process-opposing-spiral-loops.jsx";

export const id = "process-opposing-spiral-loops";

const LIMITS = Object.freeze({
  steps: { min: 3, max: 6 },
  label: 26,
  noteTitle: 28,
  noteDescription: 130,
});

export const systemInstruction = `Show ${LIMITS.steps.min} to ${LIMITS.steps.max} paired process layers as nested spiral bands with opposing arrowheads, numbered from the center outward. Use for paired processes such as outbound delivery and inbound returns, rollout and rollback, prevention and response, or onboarding and churn recovery. Give steps in the supplied pair order from inner to outer. Each step holds its exact supplied pair, with a distinct rightLabel and leftLabel of 1 to ${LIMITS.label} characters on each side. Keep the supplied side assignment and correspondence on every row; an arrow's direction never changes which labels belong to the same pair. If the request supplies summaries for both directions, give notes.left for the process named in leftLabel and notes.right for the process named in rightLabel. Each note has a title of 1 to ${LIMITS.noteTitle} characters and a description of 1 to ${LIMITS.noteDescription} characters. Omit notes when either summary is absent. Band widths are equal and schematic; never invent numbers, percentages, or dates. ${presentationInstruction("that names the paired process")}`;

const stepProperties = {
  rightLabel: { type: "string", minLength: 1, maxLength: LIMITS.label },
  leftLabel: { type: "string", minLength: 1, maxLength: LIMITS.label },
};

const noteProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.noteTitle },
  description: { type: "string", minLength: 1, maxLength: LIMITS.noteDescription },
};

const noteSchema = {
  type: "object",
  additionalProperties: false,
  properties: noteProperties,
  required: ["title", "description"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: LIMITS.steps.min,
      maxItems: LIMITS.steps.max,
      items: {
        type: "object",
        additionalProperties: false,
        properties: stepProperties,
        required: ["rightLabel", "leftLabel"],
      },
    },
    notes: {
      type: "object",
      additionalProperties: false,
      properties: { left: noteSchema, right: noteSchema },
      required: ["left", "right"],
    },
  },
  required: ["steps"],
};

export const options = {
  ...Object.fromEntries(["typography", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Spiral accent", optional: true },
};

function validStep(step, index) {
  const path = `steps[${index}]`;
  requireObject(step, path);
  requireKnownFields(step, path, stepProperties);
  return {
    rightLabel: requiredText(step.rightLabel, `${path}.rightLabel`, { max: LIMITS.label }),
    leftLabel: requiredText(step.leftLabel, `${path}.leftLabel`, { max: LIMITS.label }),
  };
}

function validNote(note, path) {
  requireObject(note, path);
  requireKnownFields(note, path, noteProperties);
  return {
    title: requiredText(note.title, `${path}.title`, { max: LIMITS.noteTitle }),
    description: requiredText(note.description, `${path}.description`, { max: LIMITS.noteDescription }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map(({ rightLabel }) => rightLabel), "right step labels");
  requireDistinctText(steps.map(({ leftLabel }) => leftLabel), "left step labels");

  let notes;
  if (value.notes !== undefined) {
    requireKnownFields(value.notes, "notes", responseSchema.properties.notes.properties);
    notes = { left: validNote(value.notes.left, "notes.left"), right: validNote(value.notes.right, "notes.right") };
  }

  return {
    ...presentationText(value),
    steps,
    ...(notes && { notes }),
  };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutOpposingSpiralLoops(parameters, measureText, options);
  return {
    body: React.createElement(OpposingSpiralLoopsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
