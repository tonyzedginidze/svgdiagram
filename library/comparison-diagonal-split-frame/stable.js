import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { DiagonalSplitBody, layoutDiagonalSplit } from "./comparison-diagonal-split-frame.jsx";

export const id = "comparison-diagonal-split-frame";

const LIMITS = Object.freeze({
  hubLabel: 20,
  title: 24,
  description: 88,
  pointMax: 60,
  minPoints: 2,
  maxPoints: 4,
});

const iconSchema = { type: "string", minLength: 1, maxLength: 64 };
const hubProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.hubLabel },
  icon: iconSchema,
};
const sideProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  points: {
    type: "array",
    minItems: LIMITS.minPoints,
    maxItems: LIMITS.maxPoints,
    items: { type: "string", minLength: 1, maxLength: LIMITS.pointMax },
  },
  icon: iconSchema,
};

export const systemInstruction =
  "Show a two-sided comparison united around one shared central hub, drawn as two diagonal-split L-brackets with stepped " +
  "bevel collars framing a central square hub, linked to two structured bullet cards on the left and right. " +
  `Give hub with a concise label (1–${LIMITS.hubLabel} characters) and a supported icon naming the shared goal, system, or subject. ` +
  `Give sides as exactly 2 entries, each with a distinct title (1–${LIMITS.title} characters), a concise description ` +
  `(1–${LIMITS.description} characters), ${LIMITS.minPoints}–${LIMITS.maxPoints} specific bullet points ` +
  `(1–${LIMITS.pointMax} characters each), and a supported icon. Never invent metrics, dates, or a winner. ` +
  "Icons: use a fitting Tabler icon such as tabler:bulb, tabler:rocket, tabler:building, tabler:users, tabler:shield-check or tabler:settings, " +
  "or a supported thesvg-color logo (-light variant when available) for a named product, company or technology. " +
  presentationInstruction("that names the two-sided comparison");

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: {
      type: "object",
      additionalProperties: false,
      properties: hubProperties,
      required: ["label", "icon"],
    },
    sides: {
      type: "array",
      minItems: 2,
      maxItems: 2,
      items: {
        type: "object",
        additionalProperties: false,
        properties: sideProperties,
        required: ["title", "description", "points", "icon"],
      },
    },
  },
  required: ["hub", "sides"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

function validSide(side, index) {
  const field = `sides[${index}]`;
  requireKnownFields(side, field, sideProperties);
  const points = requireList(side.points, `${field}.points`, {
    min: LIMITS.minPoints,
    max: LIMITS.maxPoints,
    noun: "points",
  }).map((point, pointIndex) => requiredText(point, `${field}.points[${pointIndex}]`, { max: LIMITS.pointMax }));
  return {
    title: requiredText(side.title, `${field}.title`, { max: LIMITS.title }),
    description: requiredText(side.description, `${field}.description`, { max: LIMITS.description }),
    points,
    icon: requiredIcon(side.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireKnownFields(value.hub, "hub", hubProperties);
  const hub = {
    label: requiredText(value.hub.label, "hub.label", { max: LIMITS.hubLabel }),
    icon: requiredIcon(value.hub.icon, "hub.icon"),
  };
  const sides = requireList(value.sides, "sides", { min: 2, max: 2, noun: "sides" }).map(validSide);
  requireDistinctText(sides.map((side) => side.title), "Side titles");
  return { ...presentationText(value), hub, sides };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutDiagonalSplit(parameters, measureText);
  return {
    body: React.createElement(DiagonalSplitBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
