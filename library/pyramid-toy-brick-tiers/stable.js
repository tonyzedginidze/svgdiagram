import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { ToyBrickPyramidBody, layoutToyBrickPyramid } from "./pyramid-toy-brick-tiers.jsx";

export const id = "pyramid-toy-brick-tiers";

const LIMITS = Object.freeze({ levels: { min: 3, max: 5 }, title: 24, description: 56 });

const levelProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const systemInstruction = `Show ${LIMITS.levels.min} to ${LIMITS.levels.max} layers that each rest on the one below as a stepped pyramid of toy bricks, the foundation at the bottom, each tier numbered from the foundation up with its title and description beside it. Use for a product platform built from data up to experience, capability foundations, a learning curriculum, an operating model, or any hierarchy where upper layers depend on lower ones.
Give the levels from the foundation (tier 1, the bottom) to the top, each with a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what that layer provides to the layers above it. Tier sizes are schematic and show order and support only, never amounts, effort or importance; never invent numbers or dates. Level titles differ from each other.
${presentationInstruction("that names what is being built")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    levels: {
      type: "array",
      minItems: LIMITS.levels.min,
      maxItems: LIMITS.levels.max,
      description: "Layers from the foundation (bottom tier) to the top, kept in this order.",
      items: { type: "object", additionalProperties: false, properties: levelProperties, required: Object.keys(levelProperties) },
    },
  },
  required: ["levels"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Brick accent", optional: true },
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
  const layout = layoutToyBrickPyramid(parameters, measureText, options, label);
  return { body: React.createElement(ToyBrickPyramidBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
