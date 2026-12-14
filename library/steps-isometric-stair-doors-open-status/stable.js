import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireKnownFields, requireList,
  requiredText,
} from "svgdiagram-ai/kit";
import { DOOR_KINDS, StairDoorsBody, layoutStairDoors } from "./steps-isometric-stair-doors-open-status.jsx";

export const id = "steps-isometric-stair-doors-open-status";

const LIMITS = Object.freeze({ steps: { min: 3, max: 6 }, title: 26, status: 18, description: 72 });

export const systemInstruction = `Show ${LIMITS.steps.min} to ${LIMITS.steps.max} ordered steps as a solid staircase climbing away from the viewer, a door standing on every tread and swung closed, ajar or open by that step's state, with light from each opened doorway falling across its tread, and a leader from each door to the step's numbered title, status and description. Use for stages that unlock one after another: career or growth opportunities, market entry steps, partner or certification tiers, stages of a program being unlocked.
Give the steps from the first (lowest) to the last (highest). Each has a title of 1 to ${LIMITS.title} characters; a kind of "closed" (not available yet), "ajar" (opening or under way) or "open" (available or reached), taken only from what the request says about that step; a status of 1 to ${LIMITS.status} characters naming that state in the request's own terms, such as Unlocked, In review or Locked; and a description of 1 to ${LIMITS.description} characters saying specifically what that step involves or requires. Equal steps show order only, never duration or effort; never invent numbers, dates or states.
${presentationInstruction("that names the path")}`;

const stepProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  status: { type: "string", minLength: 1, maxLength: LIMITS.status },
  kind: { type: "string", enum: DOOR_KINDS },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array", minItems: LIMITS.steps.min, maxItems: LIMITS.steps.max,
      items: { type: "object", additionalProperties: false, properties: stepProperties, required: ["title", "status", "kind", "description"] },
    },
  },
  required: ["steps"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validStep(step, index) {
  const path = `steps[${index}]`;
  requireKnownFields(step, path, stepProperties);
  return {
    title: requiredText(step.title, `${path}.title`, { max: LIMITS.title }),
    status: requiredText(step.status, `${path}.status`, { max: LIMITS.status }),
    kind: requireChoice(step.kind, `${path}.kind`, DOOR_KINDS),
    description: requiredText(step.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map((step) => step.title), "step titles");
  return { ...presentationText(value), steps };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutStairDoors(parameters, measureText, options);
  return { body: React.createElement(StairDoorsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
