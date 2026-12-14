import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { GemstoneBody, layoutGemstone } from "./framework-gemstone-crown-facets.jsx";

export const id = "framework-gemstone-crown-facets";

const LIMITS = Object.freeze({ pillars: { min: 3, max: 6 }, title: 24, description: 90, center: 28 });

export const systemInstruction = `Show ${LIMITS.pillars.min} to ${LIMITS.pillars.max} peer qualities as the facets of a cut gemstone: the stone is drawn as a faceted brilliant seen from slightly above, each quality owning one crown facet and the sector of the stone below it, numbered and labeled with its title and description beside the stone, half on each side, with an optional heading on the table. Use for what makes up one valuable whole: a value proposition, what makes a product premium, core values, the qualities of an excellent service or hire.
Give the qualities in the order supplied, left to right across the stone, each with a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what that quality is or delivers. Give center, up to ${LIMITS.center} characters, only when a short name for the whole helps (such as "Our promise"). Every facet is cut the same size, so size carries no value; never invent numbers.
${presentationInstruction("that names the whole the qualities make up")}`;

const pillarProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: { type: "string", minLength: 1, maxLength: LIMITS.center },
    pillars: { type: "array", minItems: LIMITS.pillars.min, maxItems: LIMITS.pillars.max, items: { type: "object", additionalProperties: false, properties: pillarProperties, required: ["title", "description"] } },
  },
  required: ["pillars"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validPillar(pillar, index) {
  const path = `pillars[${index}]`;
  requireKnownFields(pillar, path, pillarProperties);
  return {
    title: requiredText(pillar.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(pillar.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const center = optionalText(value.center, "center", { max: LIMITS.center });
  const pillars = requireList(value.pillars, "pillars", { ...LIMITS.pillars, noun: "qualities" }).map(validPillar);
  requireDistinctText(pillars.map((pillar) => pillar.title), "quality titles");
  return { ...presentationText(value), ...(center !== undefined && { center }), pillars };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutGemstone(parameters, measureText, options);
  return { body: React.createElement(GemstoneBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
