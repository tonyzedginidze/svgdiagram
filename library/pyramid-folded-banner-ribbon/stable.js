import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { FoldedBannerPyramidBody, layoutFoldedBannerPyramid } from "./pyramid-folded-banner-ribbon.jsx";

export const id = "pyramid-folded-banner-ribbon";

const LIMITS = Object.freeze({ levels: { min: 3, max: 6 }, title: 28, description: 88 });

const levelProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const systemInstruction = `Show ${LIMITS.levels.min} to ${LIMITS.levels.max} ordered levels that build from a broad base to a sharp apex, drawn as a continuous folded paper ribbon pyramid with numbered front bands, shaded diagonal back-folds, left-aligned headings along the left slope, and angled description banners on the right. Use for a capability maturity model, a strategy hierarchy from mission to priorities, a customer loyalty ladder, a skills progression, or any hierarchy that narrows as it rises.
Give the levels from the base (level 1, the bottom band) to the apex, each with a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what that level holds or achieves. Band widths and folds are schematic and show order and narrowing only, never quantities or proportions; never invent numbers or dates. Level titles differ from each other.
${presentationInstruction("that names what builds toward the apex")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    levels: {
      type: "array",
      minItems: LIMITS.levels.min,
      maxItems: LIMITS.levels.max,
      description: "Levels from the base (bottom band) to the apex, kept in this order.",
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
  return {
    title: requiredText(level.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(level.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const levels = requireList(value.levels, "levels", { ...LIMITS.levels, noun: "levels" }).map(validLevel);
  requireDistinctText(levels.map((level) => level.title), "level titles");
  return { ...presentationText(value), levels };
}

export function render(parameters, { measureText, options, label }) {
  const layout = layoutFoldedBannerPyramid(parameters, measureText, options, label);
  return {
    body: React.createElement(FoldedBannerPyramidBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
