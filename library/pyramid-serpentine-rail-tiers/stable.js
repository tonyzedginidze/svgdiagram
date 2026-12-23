import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { SerpentinePyramidBody, layoutSerpentinePyramid } from "./pyramid-serpentine-rail-tiers.jsx";

export const id = "pyramid-serpentine-rail-tiers";

const LIMITS = Object.freeze({ minLevels: 3, maxLevels: 6, goal: 28, title: 22, description: 64 });

export const systemInstruction = `Show ${LIMITS.minLevels} to ${LIMITS.maxLevels} ascending pyramid levels leading to one overarching goal along a continuous serpentine switchback rail: sculpted 3D beveled capsule tiers narrow from base to apex while a single tubular rail winds concentrically around alternating ends up to a summit trophy medallion and directional arrow pointing to the goal, with each tier's description anchored to its unobstructed opposite end. Use for maturity models, capability climbs, progressive enablement tracks, or layered milestones building toward one summit goal.
Give a short goal of 1 to ${LIMITS.goal} characters naming the summit outcome, and ${LIMITS.minLevels} to ${LIMITS.maxLevels} levels in base-to-apex order (first entry is the widest base foundation, last entry is the narrowest apex tier). Each level has a distinct title of 1 to ${LIMITS.title} characters and a concise description of 1 to ${LIMITS.description} characters stating specifically what that level establishes. Taper and tier widths are schematic and carry no numeric weight; never invent numbers, percentages, or dates.
${presentationInstruction("that names the ascending pyramid progression")}`;

const levelProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    goal: { type: "string", minLength: 1, maxLength: LIMITS.goal },
    levels: {
      type: "array",
      minItems: LIMITS.minLevels,
      maxItems: LIMITS.maxLevels,
      items: {
        type: "object",
        additionalProperties: false,
        properties: levelProperties,
        required: ["title", "description"],
      },
    },
  },
  required: ["goal", "levels"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validLevel(level, index) {
  const path = `levels[${index}]`;
  requireObject(level, path);
  requireKnownFields(level, path, levelProperties);
  return {
    title: requiredText(level.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(level.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const goal = requiredText(value.goal, "goal", { max: LIMITS.goal });
  const levels = requireList(value.levels, "levels", { min: LIMITS.minLevels, max: LIMITS.maxLevels, noun: "levels" }).map(validLevel);
  requireDistinctText(levels.map((level) => level.title), "level titles");
  return { ...presentationText(value), goal, levels };
}

export function render(parameters, { measureText, options, label }) {
  const layout = layoutSerpentinePyramid(parameters, measureText, options, label);
  return { body: React.createElement(SerpentinePyramidBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
