import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { UnitBacklogBottleneckBody, layoutUnitBacklogBottleneck } from "./process-isometric-unit-backlog-bottleneck.jsx";

export const id = "process-isometric-unit-backlog-bottleneck";

const LIMITS = Object.freeze({ label: 28, unit: 20, timeUnit: 12, markValue: 1e9, backlogCubes: 60, passedCubes: 24, throat: { min: 0.5, max: 6 } });

export const systemInstruction = `Show a bottleneck as a queue of unit cubes: the items waiting before a constraint piled up in front of a funnel neck whose throat is as wide as the constraint's capacity per period, and the items that have passed through set out in neat rows after it. Every cube stands for the same number of items; a shorter cube holds the remainder. Use for any queue held up by one constraint: support tickets waiting for triage, candidates waiting for interviews, releases waiting for review, orders waiting for packing.
Give unit, the plural noun for the items (1 to ${LIMITS.unit} characters, such as tickets or candidates); timeUnit, the period the capacity is measured over (1 to ${LIMITS.timeUnit} characters, such as week or day); markValue, the whole number of items one cube stands for, chosen so the backlog is at most ${LIMITS.backlogCubes} cubes, the passed items at most ${LIMITS.passedCubes} cubes, and the capacity ${LIMITS.throat.min} to ${LIMITS.throat.max} cubes wide; backlog, with label naming the stage where items wait (1 to ${LIMITS.label} characters) and count, the supplied whole number waiting; constraint, with label naming the constraint (1 to ${LIMITS.label} characters) and capacity, the supplied number of items it handles per timeUnit; passed, with label naming the stage items reach after the constraint (1 to ${LIMITS.label} characters) and count, the supplied whole number that have passed through. Use only supplied numbers; never invent, estimate or round them. The funnel's taper and the pile's shape are schematic; only cube counts and the throat width are to scale.
${presentationInstruction("that names the queue and its constraint")}`;

const backlogProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  count: { type: "integer", minimum: 1, description: "Supplied whole number of items waiting before the constraint." },
};
const constraintProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  capacity: { type: "number", exclusiveMinimum: 0, description: "Supplied number of items the constraint handles per timeUnit." },
};
const passedProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  count: { type: "integer", minimum: 1, description: "Supplied whole number of items that have passed the constraint." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun for the items." },
    timeUnit: { type: "string", minLength: 1, maxLength: LIMITS.timeUnit, description: "Period the capacity is measured over." },
    markValue: { type: "integer", minimum: 1, maximum: LIMITS.markValue, description: `Items one cube stands for: backlog at most ${LIMITS.backlogCubes} cubes, passed at most ${LIMITS.passedCubes}, capacity ${LIMITS.throat.min} to ${LIMITS.throat.max} cubes.` },
    backlog: { type: "object", additionalProperties: false, properties: backlogProperties, required: ["label", "count"] },
    constraint: { type: "object", additionalProperties: false, properties: constraintProperties, required: ["label", "capacity"] },
    passed: { type: "object", additionalProperties: false, properties: passedProperties, required: ["label", "count"] },
  },
  required: ["unit", "timeUnit", "markValue", "backlog", "constraint", "passed"],
};

export const options = {
  accent: { type: "color", label: "Cube accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validCount(part, path, properties, markValue, maxCubes) {
  requireKnownFields(part, path, properties);
  const count = requiredNumber(part.count, `${path}.count`, { min: 1, integer: true });
  const cubes = Math.ceil(count / markValue);
  if (cubes > maxCubes) throw new TypeError(`${path}.count ${count} needs ${cubes} cubes at ${markValue} per cube; choose a markValue that gives at most ${maxCubes}`);
  return { label: requiredText(part.label, `${path}.label`, { max: LIMITS.label }), count };
}

function validConstraint(constraint, markValue) {
  requireKnownFields(constraint, "constraint", constraintProperties);
  const capacity = requiredNumber(constraint.capacity, "constraint.capacity", { min: Number.MIN_VALUE });
  const throat = capacity / markValue;
  if (throat < LIMITS.throat.min || throat > LIMITS.throat.max) {
    throw new TypeError(`constraint.capacity ${capacity} is ${throat} cubes wide at ${markValue} per cube; choose a markValue that makes it ${LIMITS.throat.min} to ${LIMITS.throat.max}`);
  }
  return { label: requiredText(constraint.label, "constraint.label", { max: LIMITS.label }), capacity };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const markValue = requiredNumber(value.markValue, "markValue", { min: 1, max: LIMITS.markValue, integer: true });
  const backlog = validCount(value.backlog, "backlog", backlogProperties, markValue, LIMITS.backlogCubes);
  const constraint = validConstraint(value.constraint, markValue);
  const passed = validCount(value.passed, "passed", passedProperties, markValue, LIMITS.passedCubes);
  requireDistinctText([backlog.label, constraint.label, passed.label], "stage labels");
  return {
    ...presentationText(value),
    unit: requiredText(value.unit, "unit", { max: LIMITS.unit }), timeUnit: requiredText(value.timeUnit, "timeUnit", { max: LIMITS.timeUnit }), markValue, backlog, constraint, passed,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutUnitBacklogBottleneck(parameters, measureText, options, localize);
  return { body: React.createElement(UnitBacklogBottleneckBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
