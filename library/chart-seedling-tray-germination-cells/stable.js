import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { SeedlingTraysBody, layoutSeedlingTrays } from "./chart-seedling-tray-germination-cells.jsx";

export const id = "chart-seedling-tray-germination-cells";
const LIMITS = Object.freeze({ groups: { min: 3, max: 5 }, count: { min: 6, max: 30 }, name: 20, outcome: 24, unit: 20 });

export const systemInstruction = `Show a binary outcome compared across 3 to 5 small groups, one seedling tray per group with one cell per unit: activation per pilot cohort, conversion per sales team, adoption per beta group, pass rate per class. Supply positiveLabel, the outcome a unit reached, up to ${LIMITS.outcome} characters (such as Activated), and negativeLabel, the state of units that did not, up to ${LIMITS.outcome} characters (such as Not yet active). Supply unit, the singular noun for one unit, up to ${LIMITS.unit} characters (such as trial account). For each group give a distinct name up to ${LIMITS.name} characters, count, its whole number of units from ${LIMITS.count.min} to ${LIMITS.count.max}, and positiveCount, how many of them reached the outcome, at most count. Rates are derived from the counts. Never invent counts or rescale them. ${presentationInstruction("that names the comparison")}`;

const groupProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  count: { type: "integer", minimum: LIMITS.count.min, maximum: LIMITS.count.max },
  positiveCount: { type: "integer", minimum: 0, maximum: LIMITS.count.max },
};

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    positiveLabel: { type: "string", minLength: 1, maxLength: LIMITS.outcome },
    negativeLabel: { type: "string", minLength: 1, maxLength: LIMITS.outcome },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    groups: {
      type: "array", minItems: LIMITS.groups.min, maxItems: LIMITS.groups.max,
      items: { type: "object", additionalProperties: false, properties: groupProperties, required: Object.keys(groupProperties) },
    },
  },
  required: ["positiveLabel", "negativeLabel", "unit", "groups"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  requireObject(input, "parameters");
  requireKnownFields(input, "parameters", responseSchema.properties);
  const positiveLabel = requiredText(input.positiveLabel, "positiveLabel", { max: LIMITS.outcome });
  const negativeLabel = requiredText(input.negativeLabel, "negativeLabel", { max: LIMITS.outcome });
  requireDistinctText([positiveLabel, negativeLabel], "positiveLabel and negativeLabel");
  const unit = requiredText(input.unit, "unit", { max: LIMITS.unit });
  const groups = requireList(input.groups, "groups", { ...LIMITS.groups, noun: "groups" }).map((group, i) => {
    const field = `groups[${i}]`;
    requireObject(group, field);
    requireKnownFields(group, field, groupProperties);
    const count = requiredNumber(group.count, `${field}.count`, { ...LIMITS.count, integer: true });
    const positiveCount = requiredNumber(group.positiveCount, `${field}.positiveCount`, { min: 0, max: count, integer: true });
    return { name: requiredText(group.name, `${field}.name`, { max: LIMITS.name }), count, positiveCount };
  });
  requireDistinctText(groups.map(({ name }) => name), "group names");
  return { ...presentationText(input), positiveLabel, negativeLabel, unit, groups };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSeedlingTrays(parameters, measureText, options, localize);
  return { body: React.createElement(SeedlingTraysBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
