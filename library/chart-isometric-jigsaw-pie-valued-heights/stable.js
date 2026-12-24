import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requirePercentageTotal, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { JigsawPieBody, layoutJigsawPie } from "./chart-isometric-jigsaw-pie-valued-heights.jsx";

export const id = "chart-isometric-jigsaw-pie-valued-heights";

// A part below minShare percent leaves no room for the socket its neighbour's tab locks into.
const LIMITS = Object.freeze({ segments: { min: 3, max: 6 }, label: 24, heightLabel: 20, heightUnit: 8, minShare: 5 });

export const systemInstruction = `Show one whole split into ${LIMITS.segments.min} to ${LIMITS.segments.max} parts as a projected pie of solid jigsaw wedges, each locked to the next by a tab and socket: each wedge's angle is exactly its percentage share of the whole, and its height is exactly a second supplied value per part, on one scale from zero. Use it to set a mix beside how each part performs: revenue mix with growth per product line, budget split with priority score, portfolio allocation with risk rating, headcount by team with engagement score.
Give heightLabel of 1 to ${LIMITS.heightLabel} characters naming the second quantity (such as Growth or Risk score) and an optional heightUnit of 1 to ${LIMITS.heightUnit} characters for it (such as %, pts or /10). Give the segments clockwise from the top, each with a distinct label of 1 to ${LIMITS.label} characters, its value as a percentage share of the whole from ${LIMITS.minShare} to 100 (all values total exactly 100) and its heightValue, a finite number of zero or more in the heightUnit, with at least one above zero. Values come only from the request: never invent, rescale or round them, never add a part to complete a total, and never turn a negative quantity into a positive height.
${presentationInstruction("that names the whole and the second quantity")}`;

const segmentProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", minimum: LIMITS.minShare, maximum: 100, description: "Percentage share of the whole, where 25 is 25%; drawn as the wedge's angle" },
  heightValue: { type: "number", minimum: 0, description: "Second quantity in heightUnit, drawn as the wedge's height from zero" },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    heightLabel: { type: "string", minLength: 1, maxLength: LIMITS.heightLabel },
    heightUnit: { type: "string", minLength: 1, maxLength: LIMITS.heightUnit },
    segments: {
      type: "array",
      minItems: LIMITS.segments.min,
      maxItems: LIMITS.segments.max,
      items: { type: "object", additionalProperties: false, properties: segmentProperties, required: ["label", "value", "heightValue"] },
    },
  },
  required: ["heightLabel", "segments"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validSegment(segment, index) {
  const field = `segments[${index}]`;
  requireObject(segment, field);
  requireKnownFields(segment, field, segmentProperties);
  return {
    label: requiredText(segment.label, `${field}.label`, { max: LIMITS.label }),
    value: requiredNumber(segment.value, `${field}.value`, { min: LIMITS.minShare, max: 100 }),
    heightValue: requiredNumber(segment.heightValue, `${field}.heightValue`, { min: 0 }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const segments = requireList(value.segments, "segments", { ...LIMITS.segments, noun: "parts of one whole" }).map(validSegment);
  requireDistinctText(segments.map((segment) => segment.label), "segment labels");
  requirePercentageTotal(segments.map((segment) => segment.value), "segment values");
  if (!segments.some((segment) => segment.heightValue > 0)) throw new TypeError("at least one segments[].heightValue must be above zero to set the height scale");
  const heightUnit = optionalUnit(value.heightUnit, "heightUnit", { max: LIMITS.heightUnit });
  return {
    ...presentationText(value),
    heightLabel: requiredText(value.heightLabel, "heightLabel", { max: LIMITS.heightLabel }),
    ...(heightUnit !== undefined && { heightUnit }),
    segments,
  };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutJigsawPie(chart, measureText, options, localize);
  return { body: React.createElement(JigsawPieBody, { layout, options }), width: layout.width, height: layout.height, text: { ...(title !== undefined && { title }), ...(subtext !== undefined && { subtext }) } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
