import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber, requiredText } from "svgdiagram-ai/kit";
import { CompleteGraphPlatformsBody, layoutCompleteGraphPlatforms } from "./chart-complete-graph-disc-platforms.jsx";

export const id = "chart-complete-graph-disc-platforms";
const LIMITS = Object.freeze({ groups: { min: 2, max: 4 }, count: { min: 2, max: 12 }, name: 22, countLabel: 20, edgeLabel: 24 });

export const systemInstruction = `Show how the possible pairwise connections among participants grow much faster than the participants themselves: two to four groups of increasing size, each drawn as a network on a disc platform where every pair of nodes is linked, with its node count and the derived number of links, n(n-1)/2. Suits network effects and Metcalfe's law, communication paths as a team grows, point-to-point integrations between systems, or partner and marketplace ecosystems. Give countLabel of 1–${LIMITS.countLabel} characters naming what the nodes are, such as Members or Users, and edgeLabel of 1–${LIMITS.edgeLabel} characters naming what one link between two of them is, such as Possible connections, in the request's own terms and language. Give groups in order of strictly increasing count, each with a distinct name of 1–${LIMITS.name} characters and a count, a whole number from ${LIMITS.count.min} to ${LIMITS.count.max} taken from the request; the link counts are derived, never supplied. Never invent counts. ${presentationInstruction("that names the growth of connections")}`;

const groupProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  count: { type: "integer", minimum: LIMITS.count.min, maximum: LIMITS.count.max },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    countLabel: { type: "string", minLength: 1, maxLength: LIMITS.countLabel },
    edgeLabel: { type: "string", minLength: 1, maxLength: LIMITS.edgeLabel },
    groups: {
      type: "array",
      minItems: LIMITS.groups.min,
      maxItems: LIMITS.groups.max,
      items: { type: "object", additionalProperties: false, properties: groupProperties, required: ["name", "count"] },
    },
  },
  required: ["countLabel", "edgeLabel", "groups"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validGroup(group, index) {
  const field = `groups[${index}]`;
  requireObject(group, field);
  requireKnownFields(group, field, groupProperties);
  return {
    name: requiredText(group.name, `${field}.name`, { max: LIMITS.name }),
    count: requiredNumber(group.count, `${field}.count`, { ...LIMITS.count, integer: true }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const countLabel = requiredText(value.countLabel, "countLabel", { max: LIMITS.countLabel });
  const edgeLabel = requiredText(value.edgeLabel, "edgeLabel", { max: LIMITS.edgeLabel });
  const groups = requireList(value.groups, "groups", { ...LIMITS.groups, noun: "groups" }).map(validGroup);
  requireDistinctText(groups.map((group) => group.name), "group names");
  groups.slice(1).forEach((group, index) => {
    if (group.count <= groups[index].count) throw new TypeError(`groups[${index + 1}].count must be larger than groups[${index}].count; give groups in order of increasing count`);
  });
  return { ...presentationText(value), countLabel, edgeLabel, groups };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCompleteGraphPlatforms(chart, measureText, options, localize);
  return { body: React.createElement(CompleteGraphPlatformsBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
