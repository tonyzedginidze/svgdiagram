import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireList, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ConveyorBody, layoutConveyor } from "./process-conveyor-belt-stage-signs-unit-boxes.jsx";

export const id = "process-conveyor-belt-stage-signs-unit-boxes";

const LIMITS = Object.freeze({ stages: [3, 6], name: 18, unit: 16, count: 18 });

export const systemInstruction = `Show work in progress across the stages of one flow as a conveyor belt: each stage is a zone of the belt holding exactly one carton per unit currently in that stage, so where work piles up is seen at once. It suits orders by fulfilment stage, tickets by support step, candidates by hiring stage, or invoices by processing step. Give unit (up to ${LIMITS.unit} characters, a plural noun for what one carton counts, such as orders or tickets) only when the request states it; otherwise omit it. Give three to six stages in the flow's order, each with a distinct name of 1–${LIMITS.name} characters and a count, the whole number of units in that stage right now, from 0 to ${LIMITS.count}. Never invent counts: every number comes from the request, and a stage the request gives no count for cannot be drawn. The diagram derives the total, so never add it yourself. ${presentationInstruction("that names the flow and where work is piling up")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    stages: {
      type: "array",
      minItems: LIMITS.stages[0],
      maxItems: LIMITS.stages[1],
      items: {
        type: "object",
        properties: { name: { type: "string", minLength: 1, maxLength: LIMITS.name }, count: { type: "integer", minimum: 0, maximum: LIMITS.count } },
        required: ["name", "count"],
      },
    },
  },
  required: ["stages"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.stages, "stages", { min: LIMITS.stages[0], max: LIMITS.stages[1], noun: "stages" });
  const stages = value.stages.map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    return {
      name: requiredText(stage.name, `${field}.name`, { max: LIMITS.name }),
      count: requiredNumber(stage.count, `${field}.count`, { min: 0, max: LIMITS.count, integer: true }),
    };
  });
  requireDistinctText(stages.map((stage) => stage.name), "Stage names");
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  return { ...presentationText(value), ...(unit !== undefined && { unit }), stages };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutConveyor(parameters, measureText, localize);
  return {
    body: React.createElement(ConveyorBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
