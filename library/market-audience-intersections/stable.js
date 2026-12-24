import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { AudienceIntersectionsBody, layoutAudienceIntersections } from "./market-audience-intersections.jsx";

export const id = "market-audience-intersections";
const identifier = { type: "string", minLength: 1, maxLength: 12 };
const setsFields = {
  id: identifier,
  label: {"type": "string", "minLength": 1, "maxLength": 25},
};
const combinationsFields = {
  id: identifier,
  count: { type: "integer", minimum: 1, maximum: 100000000 },
};
const edgesFields = {
  from: identifier,
  to: identifier,
};
export const systemInstruction = `Compare the size of exclusive audience intersections with the total reach of each audience in an aligned membership plot. Use for campaign channels, opt-in categories or cross-program reach. Supply 2 to 6 sets, each with an exact id up to 12 characters and a distinct label up to 25 characters. Supply 2 to 12 combinations, each with an exact id up to 12 characters and a whole-person count from 1 to 100000000. Supply 2 to 56 membership edges, from each combination id to each included set id. Every combination has a distinct nonempty membership. Combinations are mutually exclusive and leave out people outside all sets. Never invent audience membership or counts. ${presentationInstruction("that names the audiences being compared")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    sets: { type: "array", minItems: 2, maxItems: 6, items: { type: "object", additionalProperties: false, properties: setsFields, required: Object.keys(setsFields) } },
    combinations: { type: "array", minItems: 2, maxItems: 12, items: { type: "object", additionalProperties: false, properties: combinationsFields, required: Object.keys(combinationsFields) } },
    edges: { type: "array", minItems: 2, maxItems: 56, items: { type: "object", additionalProperties: false, properties: edgesFields, required: Object.keys(edgesFields) } },
  },
  required: ["sets", "combinations", "edges"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const sets = requireList(input.sets, "sets", { min: fields.sets.minItems, max: fields.sets.maxItems, noun: "sets" }).map((item, i) => {
    const field = `sets[${i}]`;
    requireKnownFields(item, field, setsFields);
    return {
      id: requiredExactText(item.id, field + ".id", { max: identifier.maxLength }),
      label: requiredText(item.label, field + ".label", { max: setsFields.label.maxLength }),
    };
  });
  requireDistinctText(sets.map(({ label }) => label), "audience labels");
  const combinations = requireList(input.combinations, "combinations", { min: fields.combinations.minItems, max: fields.combinations.maxItems, noun: "combinations" }).map((item, i) => {
    const field = `combinations[${i}]`;
    requireKnownFields(item, field, combinationsFields);
    return {
      id: requiredExactText(item.id, field + ".id", { max: identifier.maxLength }),
      count: requiredNumber(item.count, field + ".count", { min: combinationsFields.count.minimum, max: combinationsFields.count.maximum, integer: true }),
    };
  });
  const edges = requireList(input.edges, "edges", { min: fields.edges.minItems, max: fields.edges.maxItems, noun: "memberships" }).map((item, i) => {
    const field = `edges[${i}]`;
    requireKnownFields(item, field, edgesFields);
    return {
      from: requiredExactText(item.from, field + ".from", { max: identifier.maxLength }),
      to: requiredExactText(item.to, field + ".to", { max: identifier.maxLength }),
    };
  });

  const setIds = new Set(sets.map(({ id }) => id));
  const groups = new Map(combinations.map(({ id }) => [id, new Set()]));
  if (setIds.size !== sets.length || groups.size !== combinations.length) throw new TypeError("Audience and combination ids must each be unique");
  for (const { from, to } of edges) {
    const group = groups.get(from);
    if (!group || !setIds.has(to) || group.has(to)) throw new TypeError("Each membership must uniquely link one combination to one audience");
    group.add(to);
  }
  const signatures = [...groups.values()].map((group) => JSON.stringify([...group].sort()));
  if (signatures.includes("[]") || new Set(signatures).size !== signatures.length) throw new TypeError("Combinations must represent distinct nonempty memberships");
  return { ...presentationText(input), sets, combinations, edges };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutAudienceIntersections(parameters, measureText, options, localize);
  return { body: React.createElement(AudienceIntersectionsBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
