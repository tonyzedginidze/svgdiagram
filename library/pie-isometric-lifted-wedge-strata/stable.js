import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, SEGMENT_LIMITS, STABLE_RESPONSE_PROPERTIES, equalAmountSums, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requiredExactText, requiredNumber, requiredText, segmentsInstruction, segmentsSchema,
  sumAmounts, validSegments,
} from "svgdiagram-ai/kit";
import { FOCUS_SHARE, LiftedWedgeBody, layoutLiftedWedge } from "./pie-isometric-lifted-wedge-strata.jsx";

export const id = "pie-isometric-lifted-wedge-strata";

const SEGMENTS = Object.freeze({ min: 3, max: 6 }), BREAKDOWN = Object.freeze({ min: 2, max: 5 });
const partFields = {
  label: { type: "string", minLength: 1, maxLength: SEGMENT_LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0, description: "This sub-part's positive amount in the segments' unit." },
};

export const systemInstruction = `Show the parts of one whole as a projected pie with one wedge drawn out and raised into a layered column: the layers split only that wedge into its sub-parts. Use it for revenue by region with one region by country, hours by team with one team by task, or spend by category with one category by line. ${segmentsInstruction(SEGMENTS)} Give breakdownOf as the exact label of the one segment to break out, between ${FOCUS_SHARE.min * 100}% and ${FOCUS_SHARE.max * 100}% of the whole. Give its breakdown as ${BREAKDOWN.min} to ${BREAKDOWN.max} sub-parts from the top layer down, each with a distinct label up to ${SEGMENT_LIMITS.label} characters and a positive value in the same unit; the sub-parts add up exactly to that segment's value. Never invent a sub-part to complete the sum. ${presentationInstruction("that names the whole and the part broken out")}`;

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...segmentsSchema(SEGMENTS),
    breakdownOf: { type: "string", minLength: 1, maxLength: SEGMENT_LIMITS.label },
    breakdown: {
      type: "array", minItems: BREAKDOWN.min, maxItems: BREAKDOWN.max,
      items: { type: "object", additionalProperties: false, properties: partFields, required: Object.keys(partFields) },
    },
  },
  required: ["segments", "breakdownOf", "breakdown"],
};

export const options = { typography: DESIGN_STYLE_OPTIONS.typography, palette: DESIGN_STYLE_OPTIONS.palette };

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const content = validSegments(input, SEGMENTS);
  const breakdownOf = requiredExactText(input.breakdownOf, "breakdownOf", { max: SEGMENT_LIMITS.label });
  const focus = content.segments.find(({ label }) => label === breakdownOf);
  if (!focus) throw new TypeError(`breakdownOf must be the exact label of one segment; "${breakdownOf}" is not one of ${content.segments.map(({ label }) => `"${label}"`).join(", ")}`);
  const breakdown = requireList(input.breakdown, "breakdown", { ...BREAKDOWN, noun: `sub-parts of ${breakdownOf}` }).map((part, index) => {
    const field = `breakdown[${index}]`;
    requireKnownFields(part, field, partFields);
    return {
      label: requiredText(part.label, `${field}.label`, { max: SEGMENT_LIMITS.label }),
      value: requiredNumber(part.value, `${field}.value`, { min: Number.MIN_VALUE }),
    };
  });
  requireDistinctText(breakdown.map(({ label }) => label), "breakdown labels");
  if (!equalAmountSums(breakdown.map(({ value }) => value), [focus.value])) {
    throw new TypeError(`breakdown values must add up exactly to ${breakdownOf}'s value ${focus.value}; they add up to ${sumAmounts(breakdown.map(({ value }) => value))}`);
  }
  const share = focus.value / sumAmounts(content.segments.map(({ value }) => value));
  if (share < FOCUS_SHARE.min || share > FOCUS_SHARE.max) {
    throw new TypeError(`${breakdownOf} must be between ${FOCUS_SHARE.min * 100}% and ${FOCUS_SHARE.max * 100}% of the whole to be drawn out as a wedge`);
  }
  return { ...presentationText(input), ...content, breakdownOf, breakdown };
}

export function render(parameters, { measureText, options: chosen, label: localize = englishLabels }) {
  const layout = layoutLiftedWedge(parameters, measureText, chosen, localize);
  return { body: React.createElement(LiftedWedgeBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
