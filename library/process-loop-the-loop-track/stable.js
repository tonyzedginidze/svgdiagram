import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { LoopTrackBody, layoutLoopTrack } from "./process-loop-the-loop-track.jsx";

export const id = "process-loop-the-loop-track";

const LIMITS = Object.freeze({ steps: { min: 3, max: 7 }, loops: { min: 2, max: 4 }, label: 24, description: 60, repeatLabel: 20 });

export const systemInstruction =
  `Show a linear process of ${LIMITS.steps.min} to ${LIMITS.steps.max} steps as one thick track running left to right, where ${LIMITS.loops.min} to ${LIMITS.loops.max} of the steps repeat before the process moves on: each repeating step rises into a full vertical loop of the track with a disc in its centre holding the step's icon and its repeat rule, and every other step is a marker on the flat track. ` +
  "Suits delivery processes with prototype rounds or sprints, hiring with interview rounds, content production with review cycles, manufacturing with test-and-fix runs and sales with negotiation rounds. " +
  "Give the steps in process order. " +
  `Each step has a label of 1 to ${LIMITS.label} characters and a description of 1 to ${LIMITS.description} characters saying specifically what happens in it. ` +
  `Only a step that repeats has a repeatLabel of 1 to ${LIMITS.repeatLabel} characters saying how often it repeats or until what condition, as the request states it (such as 3 sprints or Until tests pass), and an icon: a Tabler icon that fits (such as tabler:bulb, tabler:code or tabler:users) or the thesvg-color logo of a named product, company or technology, taking its -light variant when it has one. ` +
  "Steps that do not repeat have neither. Never invent repeat counts: when the request gives no count, state the condition that ends the repetition. " +
  presentationInstruction("that names the process");

const stepProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  repeatLabel: {
    type: "string",
    minLength: 1,
    maxLength: LIMITS.repeatLabel,
    description: "Only for a step that repeats: how often or until what condition, as supplied, such as 3 sprints or Until tests pass.",
  },
  icon: { type: "string", minLength: 1, maxLength: 64, description: "Only for a step that repeats, with its repeatLabel." },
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
      items: { type: "object", additionalProperties: false, properties: stepProperties, required: ["label", "description"] },
    },
  },
  required: ["steps"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function validStep(step, index) {
  const path = `steps[${index}]`;
  requireObject(step, path);
  requireKnownFields(step, path, stepProperties);
  const repeatLabel = optionalText(step.repeatLabel, `${path}.repeatLabel`, { max: LIMITS.repeatLabel });
  if ((repeatLabel === undefined) !== (step.icon === undefined)) throw new TypeError(`${path} needs both repeatLabel and icon when it repeats, and neither when it does not`);
  return {
    label: requiredText(step.label, `${path}.label`, { max: LIMITS.label }),
    description: requiredText(step.description, `${path}.description`, { max: LIMITS.description }),
    ...(repeatLabel !== undefined && { repeatLabel, icon: requiredIcon(step.icon, `${path}.icon`) }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map((step) => step.label), "step labels");
  const loops = steps.filter((step) => step.repeatLabel !== undefined).length;
  if (loops < LIMITS.loops.min || loops > LIMITS.loops.max) {
    throw new TypeError(`steps must include ${LIMITS.loops.min} to ${LIMITS.loops.max} repeating steps (with repeatLabel and icon); received ${loops}`);
  }
  return { ...presentationText(value), steps };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutLoopTrack(parameters, measureText, options);
  return {
    body: React.createElement(LoopTrackBody, { layout, options, steps: parameters.steps }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
