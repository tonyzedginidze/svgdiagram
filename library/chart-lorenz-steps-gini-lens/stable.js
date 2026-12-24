import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
  DESIGN_STYLE_OPTIONS, sumAmounts,
} from "svgdiagram-ai/kit";
import { LorenzStepsBody, layoutLorenzSteps } from "./chart-lorenz-steps-gini-lens.jsx";

export const id = "chart-lorenz-steps-gini-lens";

const LIMITS = Object.freeze({ groups: { min: 4, max: 10 }, label: 24, countLabel: 20, valueLabel: 20 });

export const systemInstruction = `Show how concentrated an amount is across a population as a Lorenz curve: ${LIMITS.groups.min} to ${LIMITS.groups.max} groups become solid columns whose widths are their shares of the population and whose sloped tops climb along the cumulative share of the amount, with the equality line drawn across and the lens between them raised as its own solid. The Gini coefficient and the top group's shares are derived from the data. Use for revenue concentration across customer tiers, income or wealth across deciles, usage across user segments, sales across stores or products.
Give countLabel, a lowercase plural noun of 1 to ${LIMITS.countLabel} characters for the members counted as it reads mid-sentence (customers, households, users), and valueLabel, a lowercase noun of 1 to ${LIMITS.valueLabel} characters for the amount they hold (revenue, income, usage); keep the capitals of proper nouns. Then groups, each with a label of 1 to ${LIMITS.label} characters, count, the whole number of members in the group (at least 1), and value, the group's total amount (zero or more, at least one group positive), all in one unit. Give the groups in any order: the drawing sorts them from lowest to highest amount per member. Never invent counts or amounts; use only those the request supplies.
${presentationInstruction("that names what is concentrated")}`;

const groupProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  count: { type: "integer", minimum: 1, maximum: Number.MAX_SAFE_INTEGER },
  value: { type: "number", minimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    countLabel: { type: "string", minLength: 1, maxLength: LIMITS.countLabel },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    groups: {
      type: "array", minItems: LIMITS.groups.min, maxItems: LIMITS.groups.max,
      items: { type: "object", additionalProperties: false, properties: groupProperties, required: ["label", "count", "value"] },
    },
  },
  required: ["countLabel", "valueLabel", "groups"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  accent: { type: "color", label: "Lens", optional: true },
};

function validGroup(group, index) {
  const path = `groups[${index}]`;
  requireKnownFields(group, path, groupProperties);
  return {
    label: requiredText(group.label, `${path}.label`, { max: LIMITS.label }),
    count: requiredNumber(group.count, `${path}.count`, { min: 1, max: Number.MAX_SAFE_INTEGER, integer: true }),
    value: requiredNumber(group.value, `${path}.value`, { min: 0 }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const groups = requireList(value.groups, "groups", { ...LIMITS.groups, noun: "groups" }).map(validGroup);
  requireDistinctText(groups.map((group) => group.label), "group labels");
  const countTotal = sumAmounts(groups.map((group) => group.count)), valueTotal = sumAmounts(groups.map((group) => group.value));
  if (!Number.isFinite(countTotal)) throw new TypeError("groups' counts must add up to a finite total");
  if (!Number.isFinite(valueTotal) || !(valueTotal > 0)) throw new TypeError("groups' values must add up to a finite positive total");
  return {
    ...presentationText(value),
    countLabel: requiredText(value.countLabel, "countLabel", { max: LIMITS.countLabel }),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    groups,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutLorenzSteps(parameters, measureText, options, localize);
  return { body: React.createElement(LorenzStepsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
