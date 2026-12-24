import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, conceptLevels, conceptMapInstruction, conceptMapSchema, presentationInstruction, presentationText,
  requireKnownFields, validConceptMap,
} from "svgdiagram-ai/kit";
import { IsometricConceptMapBody, layoutIsometricConceptMap } from "./concept-map-isometric-tablets-floor-ribbons.jsx";

export const id = "concept-map-isometric-tablets-floor-ribbons";

const LIMITS = Object.freeze({ nodes: [4, 10], edges: [3, 12], linksPerNode: 4, levels: 4, perLevel: 4 });

export const systemInstruction = `Show how the concepts of one subject relate as a concept map of solid tablets on a floor: the concepts stand in rows from the most general at the back to the most specific at the front, and every link is a ribbon on the floor carrying its linking phrase, so each ribbon reads as a statement. Suits a supply chain's actors, how a platform's parts depend on each other, the logic of a policy, or a study topic. The diagram derives the rows from the direction of the links and draws any link that skips a row or runs back as a cross-link.
${conceptMapInstruction(LIMITS)} At most ${LIMITS.perLevel} concepts sit the same number of links below the most general ones. ${presentationInstruction("that names the subject or the question the map answers")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...conceptMapSchema(LIMITS) },
  required: ["nodes", "edges"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const map = validConceptMap(value, LIMITS);
  const levels = [...conceptLevels(map.nodes, map.edges).values()];
  for (const level of new Set(levels)) {
    const held = levels.filter((value) => value === level).length;
    if (held > LIMITS.perLevel) throw new TypeError(`${held} concepts share one level; a row of this composition holds at most ${LIMITS.perLevel}; preserve the supplied relationships`);
  }
  return { ...presentationText(value), ...map };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutIsometricConceptMap(parameters, measureText, options, localize);
  return {
    body: React.createElement(IsometricConceptMapBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
