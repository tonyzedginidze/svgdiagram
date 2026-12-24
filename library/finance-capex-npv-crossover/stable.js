import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields,
  requireList, requiredExactText, requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { CapexNpvCrossoverBody, annualCashSchedule, discountedCash, incrementalCash, layoutCapexNpvCrossover } from "./finance-capex-npv-crossover.jsx";

export const id = "finance-capex-npv-crossover";
const projectsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 19},
  investment: {"type": "number", "minimum": 0.01, "maximum": 1000000000.0},
};
const cashFlowsFields = {
  project: {"type": "string", "minLength": 1, "maxLength": 19},
  yearIndex: {"type": "integer", "minimum": 1, "maximum": 12},
  value: {"type": "number", "minimum": 0, "maximum": 1000000000.0},
};
export const systemInstruction = `Compare the net present values of two alternative investments, upgrades, or capital projects over a common discount-rate range. Give one common monetary unit up to nine characters and maximum, the upper discount rate as a percentage from 1 to 100. Give exactly two projects with distinct labels up to 19 characters and positive upfront investment from 0.01 to 1,000,000,000. Give four to twenty-four cashFlows, with one for each project and each common year from year 1 onward for 2 to 12 years. Each flow names the exact project label, the whole yearIndex, and a nonnegative year-end value up to 1,000,000,000. The incremental cash-flow sequence changes sign once after ignoring zeros, and the NPVs cross inside the supplied rate interval. Use only the given cash flows and rate bounds. ${presentationInstruction("that names the two investments and their NPV comparison")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 9},
    maximum: {"type": "number", "minimum": 1, "maximum": 100},
    projects: { type: "array", minItems: 2, maxItems: 2, items: { type: "object", additionalProperties: false, properties: projectsFields, required: Object.keys(projectsFields) } },
    cashFlows: { type: "array", minItems: 4, maxItems: 24, items: { type: "object", additionalProperties: false, properties: cashFlowsFields, required: Object.keys(cashFlowsFields) } },
  },
  required: ["unit", "maximum", "projects", "cashFlows"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const unit = requiredText(input.unit, "unit", { max: 9 });
  const maximum = requiredNumber(input.maximum, "maximum", { min: 1, max: 100 });
  const projects = requireList(input.projects, "projects", { min: 2, max: 2, noun: "projects" }).map((item, i) => {
    const field = `projects[${i}]`;
    requireKnownFields(item, field, projectsFields);
    return {
      label: requiredExactText(item.label, field + ".label", { max: projectsFields.label.maxLength }),
      investment: requiredNumber(item.investment, field + ".investment", { min: 0.01, max: 1000000000.0 }),
    };
  });
  requireDistinctText(projects.map(item => item.label), "project labels");
  const cashFlows = requireList(input.cashFlows, "cashFlows", { min: 4, max: 24, noun: "cashFlows" }).map((item, i) => {
    const field = `cashFlows[${i}]`;
    requireKnownFields(item, field, cashFlowsFields);
    return {
      project: requiredExactText(item.project, field + ".project", { max: cashFlowsFields.project.maxLength }),
      yearIndex: requiredNumber(item.yearIndex, field + ".yearIndex", { min: 1, max: 12, integer: true }),
      value: requiredNumber(item.value, field + ".value", { min: 0, max: 1000000000.0 }),
    };
  });

  const records = annualCashSchedule(projects, cashFlows);
  for (const { label, entries } of records) {
    if (entries.length < 2 || entries.some(({ yearIndex }, index) => yearIndex !== index + 1)) {
      throw new TypeError(label + " needs consecutive annual cash flows from year 1");
    }
  }
  if (records[0].entries.length !== records[1].entries.length || cashFlows.length !== 2 * records[0].entries.length) {
    throw new TypeError("Both projects need the same complete horizon and every cash flow must name an exact project");
  }
  const delta = incrementalCash(records);
  const signs = delta.filter((value) => value !== 0).map(Math.sign);
  const rising = Math.sign(sumAmounts(delta)), endpoint = Math.sign(discountedCash(delta, maximum));
  if (signs.filter((sign, index) => index > 0 && sign !== signs[index - 1]).length !== 1 || rising * endpoint !== -1) {
    throw new TypeError("Incremental cash flows must have a single interior crossover within the supplied rate interval");
  }
  return { ...presentationText(input), unit, maximum, projects, cashFlows };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCapexNpvCrossover(parameters, measureText, options, localize);
  return { body: React.createElement(CapexNpvCrossoverBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
