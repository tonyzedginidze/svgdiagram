import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, conceptMapInstruction, conceptMapSchema, presentationInstruction, presentationText,
  requireKnownFields, validConceptMap,
} from "svgdiagram-ai/kit";
import { ArcConceptMapBody, layoutArcConceptMap } from "./concept-map-spine-arc-propositions.jsx";

export const id = "concept-map-spine-arc-propositions";

const LIMITS = Object.freeze({ nodes: [4, 8], edges: [3, 12], linksPerNode: 4, levels: 8 });

export const systemInstruction = `Show how the concepts of one subject relate as a concept map on a single spine: the concepts stack from the most general at the top to the most specific at the bottom, and every link is an arc from one concept to another carrying its linking phrase, so each arc reads as a statement and a link that climbs back up shows feedback. Suits a cause-and-effect chain with feedback, a learning progression, the logic of a policy, or a value chain. The diagram orders the concepts by the direction of the links, then by the order given.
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

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutArcConceptMap(parameters, measureText, options, localize);
  return {
    body: React.createElement(ArcConceptMapBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
