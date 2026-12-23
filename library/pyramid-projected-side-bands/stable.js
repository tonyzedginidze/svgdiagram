import React from "react";
import {
  DESIGN_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText,
  requireAllOrNone, requireDistinctText, requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { ProjectedSideBandsBody, layoutProjectedSideBands } from "./pyramid-projected-side-bands.jsx";

export const id = "pyramid-projected-side-bands";

const LIMITS = Object.freeze({ levels: { min: 3, max: 6 }, title: 28, description: 84 });

const levelProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", description: "Tabler icon id (for example tabler:shield-check) or thesvg-color logo id for a named product or technology." },
};

export const systemInstruction = `Show ${LIMITS.levels.min} to ${LIMITS.levels.max} ordered tiers or layers as a 3D projected side-view pyramid: bright lit fan wedges radiate from a shared lower-left apex to a slanted crease ridge, then fold rightward into stepped, right-rounded horizontal ribbon banners carrying a title, optional concise description, and right-end icon. Use for defense-in-depth security layers, a strategic planning cascade, a customer value ladder, a capability stack, or any ordered hierarchy of layers.
Give the levels in order from top (01) to bottom (0${LIMITS.levels.max}), each with a title of 1 to ${LIMITS.title} characters, an optional description of 1 to ${LIMITS.description} characters (supplied for every level or for none) saying specifically what that tier holds or delivers, and an icon. ${NODE_ICON_INSTRUCTION}
Fan wedge areas and horizontal steps are schematic and show order only, never quantities or proportions; never invent numbers or dates. Level titles differ from each other.
${presentationInstruction("that names the layered model or stack")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    levels: {
      type: "array",
      minItems: LIMITS.levels.min,
      maxItems: LIMITS.levels.max,
      description: "Ordered layers from top (01) to bottom, kept in this order.",
      items: {
        type: "object",
        additionalProperties: false,
        properties: levelProperties,
        required: ["title", "icon"],
      },
    },
  },
  required: ["levels"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Layer accent", optional: true },
};

function validLevel(level, index) {
  const path = `levels[${index}]`;
  requireObject(level, path);
  requireKnownFields(level, path, levelProperties);
  const title = requiredText(level.title, `${path}.title`, { max: LIMITS.title });
  const description = optionalText(level.description, `${path}.description`, { max: LIMITS.description });
  const icon = requiredIcon(level.icon, `${path}.icon`);
  return { title, ...(description !== undefined && { description }), icon };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const levels = requireList(value.levels, "levels", { ...LIMITS.levels, noun: "levels" }).map(validLevel);
  requireDistinctText(levels.map((level) => level.title), "level titles");
  requireAllOrNone(levels, "description", "Provide a description on every level or on none");
  return { ...presentationText(value), levels };
}

export function render(parameters, { measureText, options, label }) {
  const layout = layoutProjectedSideBands(parameters, measureText, options, label);
  return {
    body: React.createElement(ProjectedSideBandsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
