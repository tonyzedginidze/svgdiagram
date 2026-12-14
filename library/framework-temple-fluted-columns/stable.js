import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { TempleBody, layoutTemple } from "./framework-temple-fluted-columns.jsx";

export const id = "framework-temple-fluted-columns";

const LIMITS = Object.freeze({ pillars: { min: 3, max: 6 }, roof: 48, title: 24, description: 84, foundation: 64 });

export const systemInstruction = `Show one overarching goal held up by parallel supports as a classical temple: the goal on the entablature under a pediment, ${LIMITS.pillars.min} to ${LIMITS.pillars.max} fluted columns each carrying one pillar with its icon, title and description below it, and an optional foundation on the stepped podium they all stand on. It suits strategic priorities, a brand's values, a programme's workstreams or a school's ethos.
Give roof.title (1 to ${LIMITS.roof} characters) naming the goal or strategy the pillars hold up. Give ${LIMITS.pillars.min} to ${LIMITS.pillars.max} pillars in the order supplied, left to right; each has a distinct title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what that pillar contributes, and one icon id: a Tabler icon that fits (such as tabler:users, tabler:shield-check, tabler:bulb, tabler:chart-line, tabler:heart-handshake, tabler:rocket) or the thesvg-color logo of a named product, taking its -light variant when it has one. Optionally give foundation.title (1 to ${LIMITS.foundation} characters) naming the shared base every pillar rests on. Equal columns express parallel support, never measured strength, rank, sequence or a guaranteed result; never invent numbers.
${presentationInstruction("that names the goal and what holds it up")}`;

const headingSchema = (maxLength) => ({ type: "object", additionalProperties: false, properties: { title: { type: "string", minLength: 1, maxLength } }, required: ["title"] });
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
    roof: headingSchema(LIMITS.roof),
    pillars: { type: "array", minItems: LIMITS.pillars.min, maxItems: LIMITS.pillars.max, items: { type: "object", additionalProperties: false, properties: pillarProperties, required: ["title", "description", "icon"] } },
    foundation: headingSchema(LIMITS.foundation),
  },
  required: ["roof", "pillars"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validHeading(value, field, max) {
  requireKnownFields(value, field, responseSchema.properties[field].properties);
  return { title: requiredText(value.title, `${field}.title`, { max }) };
}

function validPillar(pillar, index) {
  const path = `pillars[${index}]`;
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
  return {
    ...presentationText(value),
    roof: validHeading(value.roof, "roof", LIMITS.roof),
    pillars,
    ...(value.foundation !== undefined && { foundation: validHeading(value.foundation, "foundation", LIMITS.foundation) }),
  };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutTemple(parameters, measureText, options);
  return { body: React.createElement(TempleBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
