import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, decimalIntegerGrid, presentationInstruction, presentationText,
  requireKnownFields, requireDistinctText, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { InvestmentPortfolioBody, layoutInvestmentPortfolio } from "./chart-investment-voronoi-portfolio.jsx";

export const id = "chart-investment-voronoi-portfolio";
export const systemInstruction = `Show one complete funding or resource allocation as nested area-weighted cells. Use for project investment, budget distribution or capacity planning. Supply a common additive unit of up to 12 characters and 2 to 4 distinct group labels up to 22 characters. Give 4 to 10 allocations, each with a distinct label within its group up to 24 characters, its exact group name, and a value from 0.0001 to 1000000000. Include at least two initiatives per group. Each initiative must be at least 4% of the supplied total. Never invent groups, initiatives or amounts. ${presentationInstruction("that names the investment portfolio")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type":"string","minLength":1,"maxLength":12},
    groups: {"type":"array","minItems":2,"maxItems":4,"items":{"type":"object","additionalProperties":false,"properties":{"label":{"type":"string","minLength":1,"maxLength":22}},"required":["label"]}},
    allocations: {"type":"array","minItems":4,"maxItems":10,"items":{"type":"object","additionalProperties":false,"properties":{"label":{"type":"string","minLength":1,"maxLength":24},"group":{"type":"string","minLength":1,"maxLength":22},"value":{"type":"number","minimum":0.0001,"maximum":1000000000}},"required":["label","group","value"]}},
  },
  required: ["unit","groups","allocations"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const groupSchema = fields.groups.items.properties;
  const allocationsSchema = fields.allocations.items.properties;
  const groups = requireList(input.groups, "groups", { min: fields.groups.minItems, max: fields.groups.maxItems, noun: "groups" }).map((entry, index) => {
    const field = "groups[" + index + "]";
    requireKnownFields(entry, field, groupSchema);
    return { label: requiredExactText(entry.label, field + ".label", { max: groupSchema.label.maxLength }) };
  });
  const names = groups.map(({ label }) => label);
  requireDistinctText(names, "group labels");
  const allocations = requireList(input.allocations, "allocations", { min: fields.allocations.minItems, max: fields.allocations.maxItems, noun: "allocations" }).map((entry, index) => {
    const field = "allocations[" + index + "]";
    requireKnownFields(entry, field, allocationsSchema);
    const group = requiredExactText(entry.group, field + ".group", { max: allocationsSchema.group.maxLength });
    if (!names.includes(group)) throw new TypeError(field + ".group must name a supplied group");
    return {
      label: requiredText(entry.label, field + ".label", { max: allocationsSchema.label.maxLength }),
      group,
      value: requiredNumber(entry.value, field + ".value", { min: allocationsSchema.value.minimum, max: allocationsSchema.value.maximum }),
    };
  });
  const coefficients = decimalIntegerGrid(allocations.map(({ value }) => value)).values;
  const total = coefficients.reduce((sum, value) => sum + value, 0n);
  if (coefficients.some((value) => value * 25n < total)) throw new TypeError("Each initiative must account for at least 4% of the portfolio");
  for (const group of names) {
    const entries = allocations.filter((entry) => entry.group === group);
    if (entries.length < 2) throw new TypeError(group + " needs at least two initiatives");
    requireDistinctText(entries.map(({ label }) => label), group + " initiative labels");
  }
  return { ...presentationText(input), unit, groups, allocations };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutInvestmentPortfolio(parameters, measureText, options, localize);
  return { body: React.createElement(InvestmentPortfolioBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
