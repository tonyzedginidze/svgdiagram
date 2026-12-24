import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber,
  requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { BaseplateBody, layoutBaseplate } from "./chart-baseplate-target-zones-bricks.jsx";

export const id = "chart-baseplate-target-zones-bricks";

const LIMITS = Object.freeze({ parts: { min: 2, max: 5 }, capacity: { min: 24, max: 144 }, label: 24, capacityLabel: 28, unit: 24 });

const partFields = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  plannedCount: { type: "integer", minimum: 1, maximum: LIMITS.capacity.max, description: "Supplied target, in whole units, this part should take of the capacity; the targets together are the capacity." },
  actualCount: { type: "integer", minimum: 0, maximum: 2 * LIMITS.capacity.max, description: "Supplied whole units actually allocated to this part, from zero up to twice its target." },
};

export const systemInstruction = `Show how a fixed capacity of whole units is allocated across a few themes against a target mix, as a toy-brick baseplate with one stud per unit. Each theme's target is an outlined zone of studs on the plate; its allocation is bricks covering exactly that many studs in the zone, open studs are target left unallocated, and allocation beyond the target stacks as a second course over the zone. Use it for sprint or quarter capacity across features, tech debt, bugs and unplanned work, an investment mix against its target, team hours across workstreams, or budget units across programs.
Give capacityLabel, up to ${LIMITS.capacityLabel} characters, naming the capacity, such as Sprint 42 capacity. Give unit, up to ${LIMITS.unit} characters, saying what one stud stands for, such as 1 story point. Give ${LIMITS.parts.min} to ${LIMITS.parts.max} parts in the request's order, each with a distinct label of 1 to ${LIMITS.label} characters, a plannedCount (its target, a whole number of at least 1) and an actualCount (whole units allocated, from 0 to twice the target). The plannedCounts add up to the capacity, which is ${LIMITS.capacity.min} to ${LIMITS.capacity.max} units. Targets and allocations come only from the request: never invent, rescale or round them; when targets are given as percentages, convert them only when they give whole units of the stated capacity.
${presentationInstruction("that names the capacity being allocated")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    capacityLabel: { type: "string", minLength: 1, maxLength: LIMITS.capacityLabel, description: "Heading naming the capacity, such as Sprint 42 capacity." },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "What one stud stands for, such as 1 story point." },
    parts: {
      type: "array", minItems: LIMITS.parts.min, maxItems: LIMITS.parts.max,
      items: { type: "object", additionalProperties: false, properties: partFields, required: Object.keys(partFields) },
    },
  },
  required: ["capacityLabel", "unit", "parts"],
};

export const options = { palette: DESIGN_STYLE_OPTIONS.palette };

function validPart(part, index) {
  const path = `parts[${index}]`;
  requireKnownFields(part, path, partFields);
  const plannedCount = requiredNumber(part.plannedCount, `${path}.plannedCount`, { min: 1, max: LIMITS.capacity.max, integer: true });
  return {
    label: requiredText(part.label, `${path}.label`, { max: LIMITS.label }),
    plannedCount,
    actualCount: requiredNumber(part.actualCount, `${path}.actualCount`, { min: 0, max: 2 * plannedCount, integer: true }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const capacityLabel = requiredText(value.capacityLabel, "capacityLabel", { max: LIMITS.capacityLabel });
  const unit = requiredText(value.unit, "unit", { max: LIMITS.unit });
  const parts = requireList(value.parts, "parts", { ...LIMITS.parts, noun: "parts" }).map(validPart);
  requireDistinctText(parts.map((part) => part.label), "part labels");
  const capacity = sumAmounts(parts.map((part) => part.plannedCount));
  if (capacity < LIMITS.capacity.min || capacity > LIMITS.capacity.max) {
    throw new TypeError(`Part plannedCounts must add up to a capacity of ${LIMITS.capacity.min} to ${LIMITS.capacity.max} units, not ${capacity}`);
  }
  return { ...presentationText(value), capacityLabel, unit, parts };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBaseplate(parameters, measureText, localize);
  return { body: React.createElement(BaseplateBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
