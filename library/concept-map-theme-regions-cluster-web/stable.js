import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, conceptMapInstruction, conceptMapSchema, presentationInstruction, presentationText,
  requireKnownFields, validConceptMap,
} from "svgdiagram-ai/kit";
import { ClusterConceptMapBody, layoutClusterConceptMap } from "./concept-map-theme-regions-cluster-web.jsx";

export const id = "concept-map-theme-regions-cluster-web";

const LIMITS = Object.freeze({ nodes: [5, 12], edges: [4, 14], linksPerNode: 4, levels: 12, groups: [2, 4], perGroup: 5 });

export const systemInstruction = `Show how the concepts of one subject relate across its themes as a concept map: every concept is a bubble inside its theme's region, and labeled arrows join the concepts, so the links that cross from one region to another show how the themes depend on each other. Suits the parts of a business model, a subject spanning disciplines, causes spread over teams, or the actors and resources of a system. The diagram places the bubbles itself, so the order of the lists carries no meaning. Give each group at most ${LIMITS.perGroup} concepts.
${conceptMapInstruction(LIMITS)} ${presentationInstruction("that names the subject or the question the map answers")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...conceptMapSchema(LIMITS, { grouped: true }) },
  required: ["nodes", "edges"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
  ...LINE_STYLE_OPTIONS,
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const map = validConceptMap(value, LIMITS);
  for (const group of new Set(map.nodes.map((node) => node.group))) {
    const members = map.nodes.filter((node) => node.group === group).length;
    if (members > LIMITS.perGroup) throw new TypeError(`Group ${group} holds ${members} concepts; a theme's region draws at most ${LIMITS.perGroup}`);
  }
  return { ...presentationText(value), ...map };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutClusterConceptMap(parameters, measureText, options);
  return {
    body: React.createElement(ClusterConceptMapBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
