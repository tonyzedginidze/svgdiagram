import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { CloverBody, layoutClover } from "./framework-four-leaf-clover.jsx";

export const id = "framework-four-leaf-clover";

const LIMITS = Object.freeze({ pillars: 4, title: 24, description: 80, center: 28 });

export const systemInstruction = `Show exactly ${LIMITS.pillars} peer pillars as the four heart-shaped leaves of a four-leaf clover on a curved stem: each leaf holds one pillar's icon, with a leader from the leaf to the pillar's title and description beside the clover, and an optional short label at the clover's center naming the goal they serve together. Use for four keys to success, the elements of luck and preparation, a four-part strategy, four values or four habits.
Copy supplied pillar names and their sequence into pillars; the first element is drawn at the top left and the rest follow clockwise. Each has a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what the pillar means or involves, and one icon id: a Tabler icon that fits (such as tabler:target, tabler:users, tabler:bulb, tabler:rocket, tabler:shield-check, tabler:chart-line) or the thesvg-color logo of a named product, taking its -light variant when it has one. Give center, 1 to ${LIMITS.center} characters, only when the request names the shared goal. Never invent numbers.
${presentationInstruction("that names what the four pillars achieve together")}`;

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
    center: { type: "string", minLength: 1, maxLength: LIMITS.center },
    pillars: { type: "array", minItems: LIMITS.pillars, maxItems: LIMITS.pillars, items: { type: "object", additionalProperties: false, properties: pillarProperties, required: ["title", "description", "icon"] } },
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
  const pillars = requireList(value.pillars, "pillars", { min: LIMITS.pillars, max: LIMITS.pillars, noun: "pillars" }).map(validPillar);
  requireDistinctText(pillars.map((pillar) => pillar.title), "pillar titles");
  const center = optionalText(value.center, "center", { max: LIMITS.center });
  return { ...presentationText(value), ...(center === undefined ? {} : { center }), pillars };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutClover(parameters, measureText, options);
  return { body: React.createElement(CloverBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
