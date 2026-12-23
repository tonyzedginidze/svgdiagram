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
  requiredText,
} from "svgdiagram-ai/kit";
import {
  layoutTaperedPyramid,
  TaperedPyramidBody,
} from "./pyramid-isometric-tapered-solid-tiers-side-notes.jsx";

export const id = "pyramid-isometric-tapered-solid-tiers-side-notes";

const LIMITS = Object.freeze({ min: 3, max: 4, title: 28, description: 56 });
const levelProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    levels: {
      type: "array",
      minItems: LIMITS.min,
      maxItems: LIMITS.max,
      description: "Supplied hierarchy in apex-to-base order, retained exactly.",
      items: {
        type: "object",
        additionalProperties: false,
        properties: levelProperties,
        required: ["title", "description"],
      },
    },
  },
  required: ["levels"],
};

export const systemInstruction = `Show a familiar hierarchy as one isometric tapered pyramid with upright explanations beside its tiers. It suits strategic direction to daily work, support escalation, or learning levels.
Give three to four levels in the supplied apex-to-base hierarchy order. Every level has a distinct title of 1–28 characters and a specific, informative description of 1–56 characters explaining that tier. Preserve supplied names, descriptions, hierarchy and order. Descriptions may use the request's facts and your own knowledge to explain a supplied level, without creating additional levels or relationships.
The taper, areas and heights are schematic; they do not encode quantities, elapsed time or an inferred ranking. Never invent amounts, percentages, counts or dates. The drawing does not establish a hierarchy between otherwise unordered concepts.
${presentationInstruction("that names the hierarchy")}`;

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.levels, "levels", {
    min: LIMITS.min,
    max: LIMITS.max,
    noun: "levels",
  });

  const levels = value.levels.map((level, index) => {
    const field = `levels[${index}]`;
    requireObject(level, field);
    requireKnownFields(level, field, levelProperties);
    return {
      title: requiredText(level.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(level.description, `${field}.description`, {
        max: LIMITS.description,
      }),
    };
  });

  requireDistinctText(levels.map(level => level.title), "Level titles");
  return { ...presentationText(value), levels };
}

export function render(parameters, { measureText, options, label }) {
  const layout = layoutTaperedPyramid(parameters, measureText, options, label);
  return {
    body: React.createElement(TaperedPyramidBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title: parameters.title, subtext: parameters.subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
