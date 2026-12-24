import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, conceptMapInstruction, conceptMapSchema, presentationInstruction, presentationText,
  requireKnownFields, validConceptMap,
} from "svgdiagram-ai/kit";
import { RingConceptMapBody, conceptRings, layoutRingConceptMap } from "./concept-map-generality-rings.jsx";

export const id = "concept-map-generality-rings";

const LIMITS = Object.freeze({ nodes: [4, 10], edges: [3, 14], linksPerNode: 5, levels: 10, rings: 3, perRing: 7 });

export const systemInstruction = `Show how the concepts of one subject unfold from its most general concept as a concept map on rings: the first node sits in the core, and every other concept stands on the ring that is as many links away from it, so distance from the centre is how specific a concept is. Each link carries a linking phrase and reads as a statement; links that do not lie on a concept's shortest way out are drawn as cross-links between the rings. Suits a subject overview for teaching, the parts of a strategy, or how a product's capabilities depend on each other.
List the single most general concept first. ${conceptMapInstruction(LIMITS)} No concept is more than ${LIMITS.rings} links away from the first, and at most ${LIMITS.perRing} concepts are the same number of links away. ${presentationInstruction("that names the subject or the question the map answers")}`;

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
  const map = validConceptMap(value, LIMITS);
  const { ring } = conceptRings(map.nodes, map.edges);
  const farthest = Math.max(...ring.values());
  if (farthest > LIMITS.rings) throw new TypeError(`A concept is ${farthest} links away from ${map.nodes[0].id}; this composition draws at most ${LIMITS.rings} rings; preserve the supplied relationships`);
  for (let step = 1; step <= farthest; step++) {
    const held = [...ring.values()].filter((value) => value === step).length;
    if (held > LIMITS.perRing) throw new TypeError(`${held} concepts are ${step} links away from ${map.nodes[0].id}; a ring holds at most ${LIMITS.perRing}`);
  }
  return { ...presentationText(value), ...map };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRingConceptMap(parameters, measureText, options, localize);
  return {
    body: React.createElement(RingConceptMapBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
