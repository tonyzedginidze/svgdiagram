import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, MATRIX_AXIS_TEXT, STABLE_RESPONSE_PROPERTIES, matrixAxisSchema, optionalUnit, presentationInstruction, presentationText, requireDistinctText,
  requireKnownFields, requireList, requireObject, requiredNumber, requiredText, validateMatrixAxis,
} from "svgdiagram-ai/kit";
import { PlateWeightsBody, layoutPlateWeights } from "./chart-isometric-plate-weights-centroid-drift.jsx";

export const id = "chart-isometric-plate-weights-centroid-drift";

const LIMITS = Object.freeze({ weights: { min: 3, max: 8 }, label: 22, valueLabel: 24, beforeLabel: 16, prefix: 3, suffix: 8, position: 100 });

export const systemInstruction = `Show where the centre of gravity of a mix sits on a two-axis plane: a square plate with a light grid, ${LIMITS.weights.min} to ${LIMITS.weights.max} named weights standing on it as solid discs at their supplied positions, each disc's area to scale with its amount, and the derived weighted centre marked by a pole that runs through the plate to the pin it balances on. Use for revenue mix across price and customer segments, headcount across regions placed by direction, a customer base across company size and industry, or a product portfolio across maturity and margin.
Give xAxis and yAxis, each with a label of 1 to ${MATRIX_AXIS_TEXT.label} characters naming the dimension and its low and high ends (1 to ${MATRIX_AXIS_TEXT.end} characters each, such as Enterprise and Consumer, or South and North).
Give valueLabel (1 to ${LIMITS.valueLabel} characters) naming what the amounts measure, such as Annual revenue, the currency prefix (up to ${LIMITS.prefix} characters, such as $) and the unit or magnitude suffix (up to ${LIMITS.suffix} characters, such as M or people) when applicable.
Give the weights in the request's order, each with a label of 1 to ${LIMITS.label} characters, value, its supplied positive amount, and x and y, its supplied position from 0 at the low end to ${LIMITS.position} at the high end of each axis (a segment halfway along the x axis and a quarter of the way up the y axis has x 50 and y 25).
Give before only when the request supplies where the centre sat earlier: its label (1 to ${LIMITS.beforeLabel} characters, such as 2022) and its x and y on the same scale; the drawing shows the drift from it to today's derived centre.
Every amount and position comes from the request; never invent, estimate or round them.
${presentationInstruction("that names the mix being balanced")}`;

const position = (axis) => ({ type: "number", minimum: 0, maximum: LIMITS.position, description: `Position along the ${axis} axis: 0 at its low end, ${LIMITS.position} at its high end.` });
const weightProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0, description: "Supplied amount; the disc's area is drawn to scale with it and it pulls the weighted centre." },
  x: position("x"),
  y: position("y"),
};
const beforeProperties = { label: { type: "string", minLength: 1, maxLength: LIMITS.beforeLabel }, x: position("x"), y: position("y") };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    xAxis: matrixAxisSchema(),
    yAxis: matrixAxisSchema(),
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    prefix: { type: "string", maxLength: LIMITS.prefix },
    suffix: { type: "string", maxLength: LIMITS.suffix },
    weights: {
      type: "array", minItems: LIMITS.weights.min, maxItems: LIMITS.weights.max,
      items: { type: "object", additionalProperties: false, properties: weightProperties, required: ["label", "value", "x", "y"] },
    },
    before: { type: "object", additionalProperties: false, properties: beforeProperties, required: ["label", "x", "y"] },
  },
  required: ["xAxis", "yAxis", "valueLabel", "weights"],
};

export const options = {
  accent: { type: "color", label: "Disc accent", optional: true },
  ...Object.fromEntries(["colors", "palette", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

const validPosition = (value, field) => requiredNumber(value, field, { min: 0, max: LIMITS.position });

function validAxis(value, field) {
  requireKnownFields(value, field, matrixAxisSchema().properties);
  return validateMatrixAxis(value, field);
}

function validWeight(weight, index) {
  const path = `weights[${index}]`;
  requireObject(weight, path);
  requireKnownFields(weight, path, weightProperties);
  const value = requiredNumber(weight.value, `${path}.value`, { min: 0 });
  if (value <= 0) throw new TypeError(`${path}.value must be above 0`);
  return { label: requiredText(weight.label, `${path}.label`, { max: LIMITS.label }), value, x: validPosition(weight.x, `${path}.x`), y: validPosition(weight.y, `${path}.y`) };
}

function validBefore(before) {
  requireObject(before, "before");
  requireKnownFields(before, "before", beforeProperties);
  return { label: requiredText(before.label, "before.label", { max: LIMITS.beforeLabel }), x: validPosition(before.x, "before.x"), y: validPosition(before.y, "before.y") };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const weights = requireList(value.weights, "weights", { ...LIMITS.weights, noun: "weights" }).map(validWeight);
  requireDistinctText(weights.map((weight) => weight.label), "weight labels");
  return {
    ...presentationText(value),
    xAxis: validAxis(value.xAxis, "xAxis"), yAxis: validAxis(value.yAxis, "yAxis"),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }),
    weights,
    ...(value.before !== undefined && { before: validBefore(value.before) }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPlateWeights(parameters, measureText, options, localize);
  return { body: React.createElement(PlateWeightsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
