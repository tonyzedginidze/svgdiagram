import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctIdentifiers,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredExactText,
  requiredText,
} from "svgdiagram-ai/kit";
import {
  HandoffsBody,
  layoutHandoffs,
} from "./flowchart-isometric-horizontal-swimlanes-owner-handoffs.jsx";

export const id = "flowchart-isometric-horizontal-swimlanes-owner-handoffs";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const laneProperties = { id: text(24), name: text(18) };
const stepProperties = { lane: text(24), title: text(26) };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    lanes: {
      type: "array",
      minItems: 2,
      maxItems: 4,
      items: {
        type: "object",
        additionalProperties: false,
        properties: laneProperties,
        required: ["id", "name"],
      },
    },
    steps: {
      type: "array",
      minItems: 2,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        properties: stepProperties,
        required: ["lane", "title"],
      },
    },
  },
  required: ["lanes", "steps"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish,
  accent: { type: "color", label: "Department lanes and tasks", optional: true },
};

export const systemInstruction = `Show one familiar departmental swimlane workflow with two to four horizontal owner rows and two to six consecutive tasks progressing left to right. Suitable for order fulfillment, employee onboarding and invoice processing. lanes contains two to four supplied departments in top-to-bottom reading order, each with a distinct exact internal id up to 24 characters and distinct name up to 18. steps contains two to six actual tasks in supplied workflow order; each title up to 26 belongs to its exact supplied lane id. Adjacent tasks are the actual consecutive workflow, including successive tasks in one department and a later return to a previous department. A return to an owner still advances in chronology, not rework. Keep supplied empty departments visible and never fabricate tasks for them. Do not infer decisions, parallel work, elapsed durations, completion, dependency graphs or extra steps. ${presentationInstruction("that names the cross-department workflow")}`;

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const lanes = requireList(value.lanes, "lanes", {
    min: 2,
    max: 4,
    noun: "departments",
  }).map((lane, index) => {
    const field = `lanes[${index}]`;
    requireKnownFields(lane, field, laneProperties);
    return {
      id: requiredExactText(lane.id, `${field}.id`, { max: 24 }),
      name: requiredText(lane.name, `${field}.name`, { max: 18 }),
    };
  });
  requireDistinctIdentifiers(lanes.map(({ id }) => id), "Department identities");
  requireDistinctText(lanes.map(({ name }) => name), "Department names");
  const steps = requireList(value.steps, "steps", {
    min: 2,
    max: 6,
    noun: "consecutive tasks",
  }).map((step, index) => {
    const field = `steps[${index}]`;
    requireKnownFields(step, field, stepProperties);
    const lane = requiredExactText(step.lane, `${field}.lane`, { max: 24 });
    if (!lanes.some(({ id }) => id === lane)) {
      throw new TypeError(`${field}.lane must reference an exact supplied department`);
    }
    return { lane, title: requiredText(step.title, `${field}.title`, { max: 26 }) };
  });
  return { ...presentationText(value), lanes, steps };
}

export function render(parameters, { measureText, options, theme }) {
  const layout = layoutHandoffs(parameters, measureText, options);
  return {
    body: React.createElement(HandoffsBody, {
      layout,
      accent: options.accent ?? theme.colors.accent,
    }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
