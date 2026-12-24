import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, conceptMapInstruction, conceptMapSchema, presentationInstruction, presentationText,
  requireKnownFields, validConceptMap,
} from "svgdiagram-ai/kit";
import { TieredConceptMapBody, layoutTieredConceptMap } from "./concept-map-tiered-curved-phrases.jsx";

export const id = "concept-map-tiered-curved-phrases";

const LIMITS = Object.freeze({ nodes: [4, 12], edges: [3, 16], linksPerNode: 5, levels: 5 });

export const systemInstruction = `Show how the concepts of one subject relate as a concept map: concepts in tiers from the most general at the top to the most specific at the bottom, joined by links that each carry a linking phrase, so every link reads as a statement. Suits a study topic, the parts of a product or market, how a policy works, or the vocabulary of a domain. The diagram derives the tiers from the direction of the links and draws any link that skips a tier, stays in one or climbs back as a cross-link.
${conceptMapInstruction(LIMITS)} ${presentationInstruction("that names the subject or the question the map answers")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...conceptMapSchema(LIMITS) },
  required: ["nodes", "edges"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  return { ...presentationText(value), ...validConceptMap(value, LIMITS) };
}

export async function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = await layoutTieredConceptMap(parameters, measureText, options, localize);
  return {
    body: React.createElement(TieredConceptMapBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
