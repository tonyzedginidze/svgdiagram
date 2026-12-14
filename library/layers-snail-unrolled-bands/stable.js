import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText,
  requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { SnailBody, layoutSnail } from "./layers-snail-unrolled-bands.jsx";

export const id = "layers-snail-unrolled-bands";

const LIMITS = Object.freeze({ levels: [4, 7], title: 24, description: 44 });

export const systemInstruction = `Show four to seven nested levels, from the core outward, as one coiled shell: each level is a band that rolls around the core and then unrolls into its own straight lane carrying the level's title, ending in a numbered tab. Suits rollout rings from the core team to general availability, circles of stakeholders from owners to the public, nested data-access or security scopes, or a maturity model where each level builds on the one inside it.
Give levels from the core outward: levels[0] is the core, and each later level contains or extends the one before it. Each level has a title of 1–${LIMITS.title} characters, an optional description of 1–${LIMITS.description} characters, given for every level or for none, saying what that level covers, and one icon id. Never invent numbers, dates or sizes. Equal band widths and lane lengths show order and nesting, not size.
${presentationInstruction("that names the nested levels")}
Icons: use a Tabler icon that fits the level (such as tabler:user, tabler:users, tabler:building, tabler:world, tabler:shield-lock). When a level is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants.`;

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
    levels: {
      type: "array",
      minItems: LIMITS.levels[0],
      maxItems: LIMITS.levels[1],
      items: { type: "object", additionalProperties: false, properties: levelProperties, required: ["title", "icon"] },
    },
  },
  required: ["levels"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  accent: { type: "color", label: "Accent", optional: true },
};

function validLevel(level, index) {
  const field = `levels[${index}]`;
  requireObject(level, field);
  requireKnownFields(level, field, levelProperties);
  const description = optionalText(level.description, `${field}.description`, { max: LIMITS.description });
  return {
    title: requiredText(level.title, `${field}.title`, { max: LIMITS.title }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(level.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const levels = requireList(value.levels, "levels", { min: LIMITS.levels[0], max: LIMITS.levels[1], noun: "levels" }).map(validLevel);
  requireDistinctText(levels.map((level) => level.title), "levels[].title");
  requireAllOrNone(levels, "description", "levels");
  return { ...presentationText(value), levels };
}

export function render({ title, subtext, levels }, { measureText, options }) {
  const layout = layoutSnail({ levels }, measureText, options);
  return {
    body: React.createElement(SnailBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
