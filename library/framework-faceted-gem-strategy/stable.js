import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { FacetedGemBody, layoutFacetedGem } from "./framework-faceted-gem-strategy.jsx";

export const id = "framework-faceted-gem-strategy";

const LIMITS = Object.freeze({
  pillars: { min: 4, max: 6 },
  hubTitle: 28,
  hubDescription: 64,
  title: 24,
  description: 96,
});

const hubProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.hubTitle },
  description: { type: "string", minLength: 1, maxLength: LIMITS.hubDescription },
};

const pillarProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const systemInstruction = `Show a framework with one core and ${LIMITS.pillars.min} to ${LIMITS.pillars.max} elements as a faceted brilliant-cut gem seen from the front and slightly above: the core sits on the gem's flat top face, and each element owns one colored group of crown or pavilion facets, with a leader to its label and guiding question beside the gem. Use for strategy models, value propositions, brand and positioning models, operating models, product principles or any model where several elements together serve one central idea.
Give the hub the core idea: a title of 1 to ${LIMITS.hubTitle} characters and, optionally, a description of 1 to ${LIMITS.hubDescription} characters, usually the question the core answers.
Give the pillars in reading order, each with a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters: the guiding question the element answers, or a specific statement of what it covers. They are placed alternately left and right from top to bottom, the first pair on the upper crown and the last on the lower pavilion. Never invent numbers, dates or metrics.
${presentationInstruction("that names the framework")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: { type: "object", additionalProperties: false, properties: hubProperties, required: ["title"] },
    pillars: {
      type: "array",
      minItems: LIMITS.pillars.min,
      maxItems: LIMITS.pillars.max,
      items: { type: "object", additionalProperties: false, properties: pillarProperties, required: ["title", "description"] },
    },
  },
  required: ["hub", "pillars"],
};

export const options = {
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function validPillar(pillar, index) {
  const field = `pillars[${index}]`;
  requireObject(pillar, field);
  requireKnownFields(pillar, field, pillarProperties);
  return {
    title: requiredText(pillar.title, `${field}.title`, { max: LIMITS.title }),
    description: requiredText(pillar.description, `${field}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.hub, "hub");
  requireKnownFields(value.hub, "hub", hubProperties);
  const description = optionalText(value.hub.description, "hub.description", { max: LIMITS.hubDescription });
  const hub = { title: requiredText(value.hub.title, "hub.title", { max: LIMITS.hubTitle }), ...(description !== undefined && { description }) };
  const pillars = requireList(value.pillars, "pillars", { ...LIMITS.pillars, noun: "framework pillars" }).map(validPillar);
  requireDistinctText(pillars.map((pillar) => pillar.title), "pillar titles");
  return { ...presentationText(value), hub, pillars };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutFacetedGem(parameters, measureText, options);
  return {
    body: React.createElement(FacetedGemBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
