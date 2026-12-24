import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { AccuracyTargetsBody, clusterSummary, layoutAccuracyTargets, quadrantOf } from "./matrix-accuracy-precision-targets.jsx";

export const id = "matrix-accuracy-precision-targets";

const LIMITS = Object.freeze({ groups: { min: 2, max: 4 }, observations: { min: 3, max: 12 }, name: 24, axis: 16, end: 16, unit: 8, value: 1000000 });
const axisSchema = {
  type: "object", additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.axis, description: "What this measure's error is, such as Revenue." },
    low: { type: "string", minLength: 1, maxLength: LIMITS.end, description: "What a negative miss means, such as Under-forecast." },
    high: { type: "string", minLength: 1, maxLength: LIMITS.end, description: "What a positive miss means, such as Over-forecast." },
  },
  required: ["label", "low", "high"],
};
const groupFields = { name: { type: "string", minLength: 1, maxLength: LIMITS.name } };
const observationFields = {
  group: { type: "string", minLength: 1, maxLength: LIMITS.name, description: "The exact name of the group this observation belongs to." },
  x: { type: "number", minimum: -LIMITS.value, maximum: LIMITS.value, description: "Signed miss on the horizontal measure in the shared unit; 0 is exact." },
  y: { type: "number", minimum: -LIMITS.value, maximum: LIMITS.value, description: "Signed miss on the vertical measure in the shared unit; 0 is exact." },
};
const totalObservations = LIMITS.groups.max * LIMITS.observations.max;

export const systemInstruction = `Compare how accurate and how precise two to four methods, teams, instruments or estimators are, as the familiar accuracy and precision targets in a two-by-two grid: each group is one target whose shots are its signed misses on two measures, its average miss is marked with its offset from the centre, and a dashed circle shows the spread around that average. A group whose average miss is within the accuracy limit sits in the Accurate column, otherwise Inaccurate; one whose spread is within the precision limit sits in the Precise row, otherwise Imprecise; each quadrant holds at most one group. Use it for forecasting methods' errors, estimation techniques against actuals, measurement instruments against a reference, or teams' delivery offsets. Give one unit up to ${LIMITS.unit} characters shared by both measures, such as %. Give xAxis and yAxis, each with a label up to ${LIMITS.axis} characters and the meaning of its low (negative) and high (positive) side, up to ${LIMITS.end} characters each. Give accurateWithin, the largest average miss distance counted as accurate, and preciseWithin, the largest spread counted as precise, both positive in the same unit. Give ${LIMITS.groups.min} to ${LIMITS.groups.max} groups, each with a distinct name up to ${LIMITS.name} characters, and observations, each naming its group exactly with its signed x and y miss, ${LIMITS.observations.min} to ${LIMITS.observations.max} per group. Misses and limits come only from the request: never invent or rescale them. ${presentationInstruction("that names what is being compared and on what")}`;

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    xAxis: axisSchema,
    yAxis: axisSchema,
    accurateWithin: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.value, description: "Largest distance of a group's average miss from the centre that counts as accurate, in the shared unit." },
    preciseWithin: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.value, description: "Largest root-mean-square distance of a group's observations from their average that counts as precise, in the shared unit." },
    groups: {
      type: "array", minItems: LIMITS.groups.min, maxItems: LIMITS.groups.max,
      items: { type: "object", additionalProperties: false, properties: groupFields, required: ["name"] },
    },
    observations: {
      type: "array", minItems: LIMITS.groups.min * LIMITS.observations.min, maxItems: totalObservations,
      items: { type: "object", additionalProperties: false, properties: observationFields, required: Object.keys(observationFields) },
    },
  },
  required: ["unit", "xAxis", "yAxis", "accurateWithin", "preciseWithin", "groups", "observations"],
};

export const options = { accent: { type: "color", label: "Accent", optional: true }, typography: DESIGN_STYLE_OPTIONS.typography };

function validAxis(axis, field) {
  requireKnownFields(axis, field, axisSchema.properties);
  return {
    label: requiredText(axis.label, `${field}.label`, { max: LIMITS.axis }),
    low: requiredText(axis.low, `${field}.low`, { max: LIMITS.end }),
    high: requiredText(axis.high, `${field}.high`, { max: LIMITS.end }),
  };
}

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const unit = requiredText(input.unit, "unit", { max: LIMITS.unit });
  const xAxis = validAxis(input.xAxis, "xAxis"), yAxis = validAxis(input.yAxis, "yAxis");
  const accurateWithin = requiredNumber(input.accurateWithin, "accurateWithin", { min: Number.MIN_VALUE, max: LIMITS.value });
  const preciseWithin = requiredNumber(input.preciseWithin, "preciseWithin", { min: Number.MIN_VALUE, max: LIMITS.value });
  const groups = requireList(input.groups, "groups", { ...LIMITS.groups, noun: "groups" }).map((group, index) => {
    requireKnownFields(group, `groups[${index}]`, groupFields);
    return { name: requiredText(group.name, `groups[${index}].name`, { max: LIMITS.name }) };
  });
  requireDistinctText(groups.map(({ name }) => name), "groups[].name");
  const names = new Set(groups.map(({ name }) => name));
  const observations = requireList(input.observations, "observations", { min: groups.length * LIMITS.observations.min, max: totalObservations, noun: "observations" })
    .map((observation, index) => {
      const field = `observations[${index}]`;
      requireKnownFields(observation, field, observationFields);
      const group = requiredExactText(observation.group, `${field}.group`, { max: LIMITS.name });
      if (!names.has(group)) throw new TypeError(`${field}.group "${group}" names no supplied group`);
      return {
        group,
        x: requiredNumber(observation.x, `${field}.x`, { min: -LIMITS.value, max: LIMITS.value }),
        y: requiredNumber(observation.y, `${field}.y`, { min: -LIMITS.value, max: LIMITS.value }),
      };
    });
  const taken = new Map();
  groups.forEach(({ name }) => {
    const shots = observations.filter(({ group }) => group === name);
    if (shots.length < LIMITS.observations.min || shots.length > LIMITS.observations.max) {
      throw new TypeError(`group "${name}" has ${shots.length} observations; each group needs ${LIMITS.observations.min} to ${LIMITS.observations.max}`);
    }
    const { row, column } = quadrantOf(clusterSummary(shots), { accurateWithin, preciseWithin });
    const key = `${row}-${column}`;
    if (taken.has(key)) throw new TypeError(`groups "${taken.get(key)}" and "${name}" fall in the same quadrant; each quadrant holds one group`);
    taken.set(key, name);
  });
  return { ...presentationText(input), unit, xAxis, yAxis, accurateWithin, preciseWithin, groups, observations };
}

export function render(parameters, { measureText, options: chosen, label: localize = englishLabels }) {
  const layout = layoutAccuracyTargets(parameters, measureText, chosen, localize);
  return { body: React.createElement(AccuracyTargetsBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
