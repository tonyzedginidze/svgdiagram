import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { FramedIsometricCubeBody, layoutFramedIsometricCube } from "./framework-framed-isometric-cube.jsx";

export const id = "framework-framed-isometric-cube";

const LIMITS = Object.freeze({
  pillars: 3,
  label: 26,
  description: 112,
});

const pillarProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction =
  "Show a three-pillar framework as an open-frame 3D isometric cube with three separated recessed coffer faces (01 top, 02 left wall, 03 right wall), " +
  "flanked by three linked outer pillar cards with icons. " +
  `Give exactly ${LIMITS.pillars} pillars, each with a distinct label (1–${LIMITS.label} characters), ` +
  `a specific, informative description (1–${LIMITS.description} characters), and a supported icon. ` +
  "Preserve the supplied order and wording; never invent metrics or dates. " +
  "Icons: use a fitting Tabler icon such as tabler:shield-lock, tabler:cpu, tabler:database, tabler:users, tabler:settings or tabler:rocket, " +
  "or a supported thesvg-color logo (-light variant when available) for a named product, company or technology. " +
  presentationInstruction("that names the three-pillar framework or triad");

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    pillars: {
      type: "array",
      minItems: LIMITS.pillars,
      maxItems: LIMITS.pillars,
      items: {
        type: "object",
        additionalProperties: false,
        properties: pillarProperties,
        required: ["label", "description", "icon"],
      },
    },
  },
  required: ["pillars"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

function validPillar(pillar, index) {
  const field = `pillars[${index}]`;
  requireObject(pillar, field);
  requireKnownFields(pillar, field, pillarProperties);
  return {
    label: requiredText(pillar.label, `${field}.label`, { max: LIMITS.label }),
    description: requiredText(pillar.description, `${field}.description`, { max: LIMITS.description }),
    icon: requiredIcon(pillar.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const pillars = requireList(value.pillars, "pillars", {
    min: LIMITS.pillars,
    max: LIMITS.pillars,
    noun: "pillars",
  }).map(validPillar);
  requireDistinctText(pillars.map((p) => p.label), "Pillar labels");
  return { ...presentationText(value), pillars };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutFramedIsometricCube(parameters, measureText);
  return {
    body: React.createElement(FramedIsometricCubeBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
