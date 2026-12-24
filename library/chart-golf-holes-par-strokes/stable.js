import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { GolfCourseBody, holeScale, layoutGolfCourse } from "./chart-golf-holes-par-strokes.jsx";

export const id = "chart-golf-holes-par-strokes";

const LIMITS = Object.freeze({ holes: { min: 3, max: 6 }, name: 28, plannedCount: { min: 1, max: 12 }, actualCount: { min: 1, max: 24 }, unit: 16 });

export const systemInstruction = `Show items measured against plan as holes on a golf course: each item is one hole drawn from above, its fairway as long as the planned count (par), one mowing stripe per planned unit, and the ball's flight drawn as one shot per actual unit (strokes) from the tee to the cup. A scorecard aligned under the holes lists each hole's par, strokes and the derived score to par, circled under par and boxed over par, with totals. Use for projects against their planned sprints, deals against planned meetings, hires against planned interview rounds, releases against planned weeks.
Give ${LIMITS.holes.min} to ${LIMITS.holes.max} holes in the request's order, each with a name of 1 to ${LIMITS.holes.name} characters, plannedCount: the whole planned count (${LIMITS.plannedCount.min} to ${LIMITS.plannedCount.max}) and actualCount: the whole actual count on the same basis (${LIMITS.actualCount.min} to ${LIMITS.actualCount.max}). unit (1 to ${LIMITS.unit} characters) names what both counts count, as a plural noun such as sprints, weeks or meetings. Take every count from the request; never invent or estimate one. Scores to par, golf terms and totals are derived.
${presentationInstruction("that names what is measured against plan")}`;

const holeProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  plannedCount: { type: "integer", minimum: LIMITS.plannedCount.min, maximum: LIMITS.plannedCount.max, description: "Planned whole units: the hole's par, one fairway stripe each." },
  actualCount: { type: "integer", minimum: LIMITS.actualCount.min, maximum: LIMITS.actualCount.max, description: "Actual whole units on the same basis: one shot each." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    holes: {
      type: "array", minItems: LIMITS.holes.min, maxItems: LIMITS.holes.max,
      items: { type: "object", additionalProperties: false, properties: holeProperties, required: ["name", "plannedCount", "actualCount"] },
    },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
  },
  required: ["holes", "unit"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validHole(hole, index) {
  const path = `holes[${index}]`;
  requireObject(hole, path);
  requireKnownFields(hole, path, holeProperties);
  return {
    name: requiredText(hole.name, `${path}.name`, { max: LIMITS.name }),
    plannedCount: requiredNumber(hole.plannedCount, `${path}.plannedCount`, { ...LIMITS.plannedCount, integer: true }),
    actualCount: requiredNumber(hole.actualCount, `${path}.actualCount`, { ...LIMITS.actualCount, integer: true }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const holes = requireList(value.holes, "holes", { ...LIMITS.holes, noun: "holes" }).map(validHole);
  requireDistinctText(holes.map((hole) => hole.name), "hole names");
  if (!holeScale(holes).fits) throw new TypeError("A hole has too many strokes for its par to draw each shot apart: give fewer strokes on short holes or a larger par");
  return { ...presentationText(value), holes, unit: requiredText(value.unit, "unit", { max: LIMITS.unit }) };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutGolfCourse(parameters, measureText, options, localize);
  return { body: React.createElement(GolfCourseBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
