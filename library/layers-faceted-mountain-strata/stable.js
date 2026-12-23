import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { MountainStrataBody, layoutMountainStrata } from "./layers-faceted-mountain-strata.jsx";

export const id = "layers-faceted-mountain-strata";

const LIMITS = Object.freeze({ levels: { min: 3, max: 5 }, goal: 40, title: 24, description: 80 });

export const systemInstruction = `Show ordered levels climbed toward one goal as a faceted mountain cut into equal altitude strata, ${LIMITS.levels.min} to ${LIMITS.levels.max} levels from the base to the snow-capped peak, with the goal on a pennant at the summit. Use for a maturity model, a skills path from novice to expert, a growth plan toward market leadership, or a programme climbing toward a target.
Give goal, 1 to ${LIMITS.goal} characters, the end state the climb reaches (such as Every decision backed by data). Give the levels in order: the first is the base, the last the highest level just below the summit. Each has a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what reaching that level means, and one icon id: a Tabler icon that fits (such as tabler:flag, tabler:users, tabler:chart-bar, tabler:shield-check, tabler:rocket, tabler:target) or the thesvg-color logo of a named product, taking its -light variant when it has one. Strata heights and the mountain's shape are schematic; never invent numbers.
${presentationInstruction("that names the climb and its goal")}`;

const levelProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    goal: { type: "string", minLength: 1, maxLength: LIMITS.goal },
    levels: { type: "array", minItems: LIMITS.levels.min, maxItems: LIMITS.levels.max, items: { type: "object", additionalProperties: false, properties: levelProperties, required: ["title", "description", "icon"] } },
  },
  required: ["goal", "levels"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Accent", optional: true },
};

function validLevel(level, index) {
  const path = `levels[${index}]`;
  requireKnownFields(level, path, levelProperties);
  return {
    title: requiredText(level.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(level.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(level.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const goal = requiredText(value.goal, "goal", { max: LIMITS.goal });
  const levels = requireList(value.levels, "levels", { ...LIMITS.levels, noun: "levels" }).map(validLevel);
  requireDistinctText(levels.map((level) => level.title), "level titles");
  return { ...presentationText(value), goal, levels };
}

export function render(parameters, { measureText, options, label }) {
  const layout = layoutMountainStrata(parameters, measureText, options, label);
  return { body: React.createElement(MountainStrataBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
