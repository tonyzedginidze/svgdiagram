import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields,
  requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { ExplodedDieBody, layoutExplodedDie } from "./framework-exploded-die-faces.jsx";

export const id = "framework-exploded-die-faces";

const LIMITS = Object.freeze({ pillars: 3, title: 24, description: 90 });

export const systemInstruction = `Show exactly ${LIMITS.pillars} pillars as the three visible faces of a die pulled slightly apart from its core, each face carrying its pillar's icon and as many pips as its number, with a numbered entry beside the die giving its title and description. Use for the three dimensions of one decision, the three pillars of a strategy or offer, three factors that together decide an outcome, or the parts of a bet ("roll the dice").
Give the pillars in order: the first sits on the top face, the second on the lower-left face, the third on the lower-right face. Each has a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what that pillar covers, and a Tabler icon that names it (such as tabler:target, tabler:coins, tabler:users), drawn in one color on its face. The faces are equal, so they carry no size, weight or score; never invent numbers.
${presentationInstruction("that names the decision or framework the three pillars make up")}`;

const pillarProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64, pattern: "^tabler:" },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    pillars: { type: "array", minItems: LIMITS.pillars, maxItems: LIMITS.pillars, items: { type: "object", additionalProperties: false, properties: pillarProperties, required: ["title", "description", "icon"] } },
  },
  required: ["pillars"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

// A face draws its icon in the ink that holds on its color, so it takes a single-color Tabler icon, never a logo.
function requiredTablerIcon(value, field) {
  const icon = requiredIcon(value, field);
  if (!icon.startsWith("tabler:")) throw new TypeError(`${field} must be a Tabler icon (tabler:<name>), drawn in one color on its face`);
  return icon;
}

function validPillar(pillar, index) {
  const path = `pillars[${index}]`;
  requireKnownFields(pillar, path, pillarProperties);
  return {
    title: requiredText(pillar.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(pillar.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredTablerIcon(pillar.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const pillars = requireList(value.pillars, "pillars", { min: LIMITS.pillars, max: LIMITS.pillars, noun: "pillars" }).map(validPillar);
  requireDistinctText(pillars.map((pillar) => pillar.title), "pillar titles");
  return { ...presentationText(value), pillars };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutExplodedDie(parameters, measureText, options);
  return { body: React.createElement(ExplodedDieBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
