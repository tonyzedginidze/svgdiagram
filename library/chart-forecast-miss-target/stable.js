import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { BOARD_REACH, MissTargetBody, layoutMissTarget } from "./chart-forecast-miss-target.jsx";

export const id = "chart-forecast-miss-target";

const LIMITS = Object.freeze({ observations: { min: 3, max: 9 }, rings: { min: 1, max: 3 }, label: 22, axis: 16, end: 16, unit: 8, value: 1000000 });
const axisSchema = {
  type: "object", additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.axis, description: "What this measure is, such as Cost." },
    low: { type: "string", minLength: 1, maxLength: LIMITS.end, description: "What a negative miss means, such as Under budget." },
    high: { type: "string", minLength: 1, maxLength: LIMITS.end, description: "What a positive miss means, such as Over budget." },
  },
  required: ["label", "low", "high"],
};
const observationFields = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  x: { type: "number", minimum: -LIMITS.value, maximum: LIMITS.value, description: "Signed miss on the horizontal measure in the shared unit; 0 is exact, and 12 means 12 when the unit is %." },
  y: { type: "number", minimum: -LIMITS.value, maximum: LIMITS.value, description: "Signed miss on the vertical measure in the shared unit; 0 is exact." },
};

export const systemInstruction = `Show how far a set of estimates, forecasts or deliveries landed from a perfect result, as darts on a target: each observation is one dart at its signed miss on two measures, so a shared direction of error shows as darts clustered off-centre. Use it for cost and schedule variance of projects, forecast error on two metrics, or delivery offsets. Give one unit up to ${LIMITS.unit} characters shared by both measures, such as %. Give xAxis and yAxis, each with a label up to ${LIMITS.axis} characters and the meaning of its low (negative) and high (positive) side, up to ${LIMITS.end} characters each. Give ${LIMITS.rings.min} to ${LIMITS.rings.max} rings as increasing positive tolerance distances from the bullseye in the same unit. Give ${LIMITS.observations.min} to ${LIMITS.observations.max} observations, each with a label up to ${LIMITS.label} characters and its signed x and y miss; every miss lies within ${BOARD_REACH} times the outer ring. Misses and tolerances come only from the request: never invent or rescale them. ${presentationInstruction("that names what was estimated and what it is compared with")}`;

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    xAxis: axisSchema,
    yAxis: axisSchema,
    rings: { type: "array", minItems: LIMITS.rings.min, maxItems: LIMITS.rings.max, items: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.value } },
    observations: {
      type: "array", minItems: LIMITS.observations.min, maxItems: LIMITS.observations.max,
      items: { type: "object", additionalProperties: false, properties: observationFields, required: Object.keys(observationFields) },
    },
  },
  required: ["unit", "xAxis", "yAxis", "rings", "observations"],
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
  const rings = requireList(input.rings, "rings", { ...LIMITS.rings, noun: "rings" })
    .map((ring, index) => requiredNumber(ring, `rings[${index}]`, { min: Number.MIN_VALUE, max: LIMITS.value }));
  rings.slice(1).forEach((ring, index) => {
    if (ring <= rings[index]) throw new TypeError("rings must increase from the innermost tolerance to the outermost");
  });
  const outerRing = rings.at(-1);
  const observations = requireList(input.observations, "observations", { ...LIMITS.observations, noun: "observations" }).map((observation, index) => {
    const field = `observations[${index}]`;
    requireKnownFields(observation, field, observationFields);
    const x = requiredNumber(observation.x, `${field}.x`, { min: -LIMITS.value, max: LIMITS.value });
    const y = requiredNumber(observation.y, `${field}.y`, { min: -LIMITS.value, max: LIMITS.value });
    if (Math.hypot(x / outerRing, y / outerRing) > BOARD_REACH) throw new TypeError(`${field} lies beyond ${BOARD_REACH} times the outer ring; supply a wider outer ring to draw it`);
    return { label: requiredText(observation.label, `${field}.label`, { max: LIMITS.label }), x, y };
  });
  return { ...presentationText(input), unit, xAxis, yAxis, rings, observations };
}

export function render(parameters, { measureText, options: chosen, label: localize = englishLabels }) {
  const layout = layoutMissTarget(parameters, measureText, chosen, localize);
  return { body: React.createElement(MissTargetBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
