import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { LotusBody, layoutLotus } from "./framework-lotus-fanned-petals.jsx";

export const id = "framework-lotus-fanned-petals";

const LIMITS = Object.freeze({ pillars: { min: 3, max: 7 }, title: 24, description: 80 });

export const systemInstruction = `Show ${LIMITS.pillars.min} to ${LIMITS.pillars.max} peer pillars as the petals of one lotus flower fanning up from a cup of sepals on calm water: each petal holds one pillar's icon, with a leader from its tip to the pillar's title and description beside the flower. Use for wellbeing pillars, culture values, the dimensions of holistic growth, the elements of balance in a life, team or brand.
Give the pillars in the order supplied, left to right across the flower, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what the pillar means or involves, and one icon id: a Tabler icon that fits (such as tabler:heart, tabler:brain, tabler:users, tabler:leaf, tabler:moon, tabler:coin) or the thesvg-color logo of a named product, taking its -light variant when it has one. Never invent numbers.
${presentationInstruction("that names what the pillars make up")}`;

const pillarProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    pillars: { type: "array", minItems: LIMITS.pillars.min, maxItems: LIMITS.pillars.max, items: { type: "object", additionalProperties: false, properties: pillarProperties, required: ["title", "description", "icon"] } },
  },
  required: ["pillars"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validPillar(pillar, index) {
  const path = `pillars[${index}]`;
  requireObject(pillar, path);
  requireKnownFields(pillar, path, pillarProperties);
  return {
    title: requiredText(pillar.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(pillar.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(pillar.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const pillars = requireList(value.pillars, "pillars", { ...LIMITS.pillars, noun: "pillars" }).map(validPillar);
  requireDistinctText(pillars.map((pillar) => pillar.title), "pillar titles");
  return { ...presentationText(value), pillars };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutLotus(parameters, measureText, options);
  return { body: React.createElement(LotusBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
