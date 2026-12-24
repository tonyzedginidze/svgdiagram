import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText, requireKnownFields, requireList,
  requiredText,
} from "svgdiagram-ai/kit";
import { WheelRingCellsBody, layoutWheelRingCells } from "./chart-wheel-sector-ring-cells-scores-targets.jsx";

export const id = "chart-wheel-sector-ring-cells-scores-targets";

const LIMITS = Object.freeze({ segments: { min: 5, max: 10 }, scoreMax: { min: 5, max: 10 }, label: 18, roleLabel: 16 });

export const systemInstruction = `Show ${LIMITS.segments.min} to ${LIMITS.segments.max} named areas as equal sectors of one wheel, each sector cut into one ring cell per point of a shared whole-number scale, with as many cells filled from the hub outward as the area's score, and an optional target score outlined at its ring. Suits balance and readiness checks across peer areas: a personal wheel of life, a team capability self-assessment, a product maturity audit, a supplier scorecard.
Give scoreMax, the top of the request's scale, a whole number from ${LIMITS.scoreMax.min} to ${LIMITS.scoreMax.max}. Give segments in the request's order, the first drawn at the top and the rest clockwise, each with a label of 1 to ${LIMITS.label} characters and value, its whole-number score from 0 to scoreMax; optional target is the whole-number target score from 1 to scoreMax, given for every segment or for none. Give currentLabel of 1 to ${LIMITS.roleLabel} characters naming the scores in the request's terms (such as Today or Self-rated); give targetLabel of 1 to ${LIMITS.roleLabel} characters naming the targets only when targets are given. Use only scores and targets the request supplies; never invent, round or rescale numbers.
${presentationInstruction("that names the assessment")}`;

const segmentProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "integer", minimum: 0, maximum: LIMITS.scoreMax.max },
  target: { type: "number", minimum: 1, maximum: LIMITS.scoreMax.max },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    scoreMax: { type: "integer", minimum: LIMITS.scoreMax.min, maximum: LIMITS.scoreMax.max },
    segments: { type: "array", minItems: LIMITS.segments.min, maxItems: LIMITS.segments.max, items: { type: "object", additionalProperties: false, properties: segmentProperties, required: ["label", "value"] } },
    currentLabel: { type: "string", minLength: 1, maxLength: LIMITS.roleLabel },
    targetLabel: { type: "string", minLength: 1, maxLength: LIMITS.roleLabel },
  },
  required: ["scoreMax", "segments", "currentLabel"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function wholeScore(value, field, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) throw new TypeError(`${field} must be a whole number from ${min} to ${max}`);
  return value;
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const scoreMax = wholeScore(value.scoreMax, "scoreMax", LIMITS.scoreMax.min, LIMITS.scoreMax.max);
  const segments = requireList(value.segments, "segments", { ...LIMITS.segments, noun: "segments" }).map((segment, index) => {
    const path = `segments[${index}]`;
    requireKnownFields(segment, path, segmentProperties);
    return {
      label: requiredText(segment.label, `${path}.label`, { max: LIMITS.label }),
      value: wholeScore(segment.value, `${path}.value`, 0, scoreMax),
      ...(segment.target !== undefined && { target: wholeScore(segment.target, `${path}.target`, 1, scoreMax) }),
    };
  });
  requireDistinctText(segments.map((segment) => segment.label), "segment labels");
  requireAllOrNone(segments, "target", "segments need a target for every segment or for none");
  const hasTargets = segments[0].target !== undefined;
  if (hasTargets && value.targetLabel === undefined) throw new TypeError("targetLabel is required when targets are given");
  if (!hasTargets && value.targetLabel !== undefined) throw new TypeError("targetLabel is only for supplied targets");
  return {
    ...presentationText(value),
    scoreMax,
    segments,
    currentLabel: requiredText(value.currentLabel, "currentLabel", { max: LIMITS.roleLabel }),
    ...(hasTargets && { targetLabel: requiredText(value.targetLabel, "targetLabel", { max: LIMITS.roleLabel }) }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutWheelRingCells(parameters, measureText, options, localize);
  return { body: React.createElement(WheelRingCellsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
