import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { SemicircleFanBody, layoutSemicircleFan } from "./hub-semicircle-arc-segments.jsx";

export const id = "hub-semicircle-arc-segments";

const LIMITS = Object.freeze({ minSegments: 3, maxSegments: 6, hubTitle: 26, hubDescription: 112, title: 24, description: 84 });

export const systemInstruction = `Show one central hub and ${LIMITS.minSegments} to ${LIMITS.maxSegments} peer capabilities or pillars radiating from it across a sculpted 3D semicircular fan: the hub title, description, and circular icon medallion sit on the left, framed by a right-facing semicircular arch of beveled annular wedges with recessed inner collars and circular icon badges, connecting out to arc-staggered titles and descriptions on the right. Use for operating model pillars, platform capabilities, service domains, or core drivers anchored to one shared hub.
Give one hub object with a title of 1 to ${LIMITS.hubTitle} characters, a description of 1 to ${LIMITS.hubDescription} characters, and one Tabler icon id (such as tabler:share, tabler:cpu, tabler:building). Give ${LIMITS.minSegments} to ${LIMITS.maxSegments} segments in top-to-bottom order along the semicircle, preserving supplied order. Each segment has a distinct title of 1 to ${LIMITS.title} characters, a concise description of 1 to ${LIMITS.description} characters stating specifically what that pillar delivers, and one icon id: a Tabler icon that fits (such as tabler:eye, tabler:coins, tabler:tool, tabler:chart-bar, tabler:puzzle, tabler:shield-check) or the thesvg-color logo of a named product, taking its -light variant when it has one. Segment areas are schematic and carry no numeric weight or sequence; never invent numbers, percentages, or dates.
${presentationInstruction("that names the hub-and-spoke model")}`;

const hubProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.hubTitle },
  description: { type: "string", minLength: 1, maxLength: LIMITS.hubDescription },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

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
    hub: {
      type: "object",
      additionalProperties: false,
      properties: hubProperties,
      required: ["title", "description", "icon"],
    },
    segments: {
      type: "array",
      minItems: LIMITS.minSegments,
      maxItems: LIMITS.maxSegments,
      items: {
        type: "object",
        additionalProperties: false,
        properties: segmentProperties,
        required: ["title", "description", "icon"],
      },
    },
  },
  required: ["hub", "segments"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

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
  requireObject(value.hub, "hub");
  requireKnownFields(value.hub, "hub", hubProperties);
  const hub = {
    title: requiredText(value.hub.title, "hub.title", { max: LIMITS.hubTitle }),
    description: requiredText(value.hub.description, "hub.description", { max: LIMITS.hubDescription }),
    icon: requiredIcon(value.hub.icon, "hub.icon"),
  };
  const segments = requireList(value.segments, "segments", { min: LIMITS.minSegments, max: LIMITS.maxSegments, noun: "segments" }).map(validSegment);
  requireDistinctText(segments.map((segment) => segment.title), "segment titles");
  return { ...presentationText(value), hub, segments };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSemicircleFan(parameters, measureText, options, localize);
  return { body: React.createElement(SemicircleFanBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
