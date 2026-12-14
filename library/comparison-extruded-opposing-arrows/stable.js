import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireAllOrNone,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { ExtrudedOpposingArrowsBody, layoutExtrudedOpposingArrows } from "./comparison-extruded-opposing-arrows.jsx";

export const id = "comparison-extruded-opposing-arrows";

const LIMITS = Object.freeze({
  sides: 2,
  label: 28,
  description: 124,
  minPoints: 2,
  maxPoints: 4,
  point: 56,
});

const sideProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
  points: {
    type: "array",
    minItems: LIMITS.minPoints,
    maxItems: LIMITS.maxPoints,
    items: { type: "string", minLength: 1, maxLength: LIMITS.point },
    description: "Optional 2–4 concise supporting points under this side (supply for both sides or for neither).",
  },
};

export const systemInstruction =
  "Show two opposing or mutually reinforcing forces as two thick 3D-extruded curved arrows interlocked in an S-shaped pair, " +
  "flanked by two aligned narrative cards. The first side (01) pairs with the upper-right arrow and right card; the second side (02) " +
  "pairs with the lower-left arrow and left card. " +
  `Give exactly ${LIMITS.sides} sides, each with a distinct label (1–${LIMITS.label} characters), ` +
  `a specific, informative description (1–${LIMITS.description} characters), a supported icon, and optionally ${LIMITS.minPoints}–${LIMITS.maxPoints} ` +
  `concise supporting points (1–${LIMITS.point} characters each; supply points for both sides or for neither). ` +
  "Preserve the supplied order and wording; never invent metrics or dates. " +
  "Icons: use a fitting Tabler icon such as tabler:rocket, tabler:shield-check, tabler:bulb, tabler:clock, tabler:scale or tabler:arrows-exchange, " +
  "or a supported thesvg-color logo (-light variant when available) for a named product, company or technology. " +
  presentationInstruction("that names the two-sided comparison or tension");

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    sides: {
      type: "array",
      minItems: LIMITS.sides,
      maxItems: LIMITS.sides,
      items: {
        type: "object",
        additionalProperties: false,
        properties: sideProperties,
        required: ["label", "description", "icon"],
      },
    },
  },
  required: ["sides"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

function validSide(side, index) {
  const field = `sides[${index}]`;
  requireObject(side, field);
  requireKnownFields(side, field, sideProperties);
  const result = {
    label: requiredText(side.label, `${field}.label`, { max: LIMITS.label }),
    description: requiredText(side.description, `${field}.description`, { max: LIMITS.description }),
    icon: requiredIcon(side.icon, `${field}.icon`),
  };
  if (side.points !== undefined) {
    result.points = requireList(side.points, `${field}.points`, {
      min: LIMITS.minPoints,
      max: LIMITS.maxPoints,
      noun: "points",
    }).map((pt, ptIndex) => requiredText(pt, `${field}.points[${ptIndex}]`, { max: LIMITS.point }));
  }
  return result;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const sides = requireList(value.sides, "sides", {
    min: LIMITS.sides,
    max: LIMITS.sides,
    noun: "sides",
  }).map(validSide);
  requireDistinctText(sides.map((s) => s.label), "Side labels");
  requireAllOrNone(sides, "points", "sides[].points must be supplied for both sides or for neither");
  return { ...presentationText(value), sides };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutExtrudedOpposingArrows(parameters, measureText);
  return {
    body: React.createElement(ExtrudedOpposingArrowsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
