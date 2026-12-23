import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { SpiralConeBody, layoutSpiralCone } from "./pyramid-spiral-cone-tiers.jsx";

export const id = "pyramid-spiral-cone-tiers";

const LIMITS = Object.freeze({ levels: { min: 3, max: 5 }, title: 24, description: 64 });

const levelProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const systemInstruction = `Show ${LIMITS.levels.min} to ${LIMITS.levels.max} ordered levels that narrow from a broad base to a single sharp point, drawn as an upright cone of twisted tiers, each tier numbered from the base up with its title and description beside it. Use for strategy cascading from mission to this quarter's priorities, a focus funnel from all ideas to the one bet, priority levels, a skills progression to mastery, or any hierarchy that narrows as it rises.
Give the levels from the base (level 1, the bottom tier) to the apex, each with a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what that level holds or decides. Tier sizes and the twist are schematic and show order and narrowing only, never amounts, effort or importance; never invent numbers or dates. Level titles differ from each other.
${presentationInstruction("that names what narrows toward the apex")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    levels: {
      type: "array",
      minItems: LIMITS.levels.min,
      maxItems: LIMITS.levels.max,
      description: "Levels from the base (bottom tier) to the apex, kept in this order.",
      items: { type: "object", additionalProperties: false, properties: levelProperties, required: Object.keys(levelProperties) },
    },
  },
  required: ["levels"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Tier accent", optional: true },
};

function validLevel(level, index) {
  const path = `levels[${index}]`;
  requireObject(level, path);
  requireKnownFields(level, path, levelProperties);
  return { title: requiredText(level.title, `${path}.title`, { max: LIMITS.title }), description: requiredText(level.description, `${path}.description`, { max: LIMITS.description }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const levels = requireList(value.levels, "levels", { ...LIMITS.levels, noun: "levels" }).map(validLevel);
  requireDistinctText(levels.map((level) => level.title), "level titles");
  return { ...presentationText(value), levels };
}

export function render(parameters, { measureText, options, label }) {
  const layout = layoutSpiralCone(parameters, measureText, options, label);
  return { body: React.createElement(SpiralConeBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
