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
import { ProjectedGearCalloutsBody, layoutProjectedGearCallouts } from "./framework-projected-3d-gear-callouts.jsx";

export const id = "framework-projected-3d-gear-callouts";

const LIMITS = Object.freeze({
  parts: [4, 6],
  title: 24,
  description: 84,
});

export const systemInstruction = `Show ${LIMITS.parts[0]}–${LIMITS.parts[1]} interlocked components of an engine or operational framework as icons mounted on a central projected 3D mechanical gear, linked by color-coded leaders to split left and right detail cards. It suits operational engines, revenue operations, system mechanics, reliability frameworks, and capability models. parts holds ${LIMITS.parts[0]}–${LIMITS.parts[1]} components arranged clockwise starting top-right. Each part has title (card heading, up to ${LIMITS.title} characters), description (concise explanation on the card, up to ${LIMITS.description} characters), and icon (a Tabler icon mounted on the gear's front face, such as tabler:database, tabler:clock, tabler:settings, tabler:chart-bar, tabler:target-arrow, or tabler:speakerphone). ${presentationInstruction("that names the operational engine or framework")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const partSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.title),
    description: textSchema(LIMITS.description),
    icon: textSchema(48),
  },
  required: ["title", "description", "icon"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    parts: { type: "array", items: partSchema, minItems: LIMITS.parts[0], maxItems: LIMITS.parts[1] },
  },
  required: ["parts"],
  additionalProperties: false,
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);
  requireList(v.parts, "parts", { min: LIMITS.parts[0], max: LIMITS.parts[1], noun: "gear parts" });
  const parts = v.parts.map((part, index) => {
    const field = `parts[${index}]`;
    requireObject(part, field);
    requireKnownFields(part, field, partSchema.properties);
    return {
      title: requiredText(part.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(part.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(part.icon, `${field}.icon`),
    };
  });
  requireDistinctText(parts.map((part) => part.title), "parts.title");
  return {
    ...presentationText(v),
    parts,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutProjectedGearCallouts(parameters, measureText, renderOptions);
  return {
    body: React.createElement(ProjectedGearCalloutsBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
