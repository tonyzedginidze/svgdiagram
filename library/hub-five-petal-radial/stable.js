import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { FivePetalRadialBody, layoutFivePetalRadial } from "./hub-five-petal-radial.jsx";

export const id = "hub-five-petal-radial";

const LIMITS = Object.freeze({ segments: 5, center: 24, title: 24, description: 68 });

export const systemInstruction = `Show ${LIMITS.segments} peer dimensions, pillars, or capability areas radiating around one central theme as a five-petal radial blossom: a central circular hub framed by a five-segment orbital ring, surrounded by five equal curved petals with sculpted inner accent cuffs, each holding a circular icon badge, title, and concise description inside the petal. Use for launch readiness criteria, customer experience pillars, governance domains, or five-part frameworks around one core goal.
Give a short center label of 1 to ${LIMITS.center} characters naming the central theme, and exactly ${LIMITS.segments} segments in clockwise order starting at top-left (top-left, top-right, right, bottom, left), preserving the supplied order. Each segment has a title of 1 to ${LIMITS.title} characters, a concise description of 1 to ${LIMITS.description} characters stating specifically what that area covers, and one icon id: a Tabler icon that fits (such as tabler:shield-check, tabler:compass, tabler:receipt, tabler:lifebuoy, tabler:lock, tabler:bulb) or the thesvg-color logo of a named product, taking its -light variant when it has one. Petal areas are schematic and carry no numeric weight, rank, or sequence; never invent numbers, percentages, or dates.
${presentationInstruction("that names the five-part radial model")}`;

const segmentProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: { type: "string", minLength: 1, maxLength: LIMITS.center },
    segments: {
      type: "array",
      minItems: LIMITS.segments,
      maxItems: LIMITS.segments,
      items: {
        type: "object",
        additionalProperties: false,
        properties: segmentProperties,
        required: ["title", "description", "icon"],
      },
    },
  },
  required: ["center", "segments"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validSegment(segment, index) {
  const path = `segments[${index}]`;
  requireObject(segment, path);
  requireKnownFields(segment, path, segmentProperties);
  return {
    title: requiredText(segment.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(segment.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(segment.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const center = requiredText(value.center, "center", { max: LIMITS.center });
  const segments = requireList(value.segments, "segments", { min: LIMITS.segments, max: LIMITS.segments, noun: "segments" }).map(validSegment);
  requireDistinctText(segments.map((segment) => segment.title), "segment titles");
  return { ...presentationText(value), center, segments };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFivePetalRadial(parameters, measureText, options, localize);
  return { body: React.createElement(FivePetalRadialBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
