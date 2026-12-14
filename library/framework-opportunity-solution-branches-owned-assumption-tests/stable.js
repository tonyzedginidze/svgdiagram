import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { OpportunityTestsBody, layoutOpportunityTests } from "./framework-opportunity-solution-branches-owned-assumption-tests.jsx";

export const id = "framework-opportunity-solution-branches-owned-assumption-tests";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const object = properties => ({ type: "object", additionalProperties: false, properties, required: Object.keys(properties) });
const opportunityProperties = { id: text(24), title: text(42) };
const solutionProperties = { id: text(24), group: text(24), title: text(42) };
const experimentProperties = { group: text(24), title: text(32), description: text(64) };
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    subjectLabel: text(24),
    goal: text(48),
    columns: { type: "array", minItems: 3, maxItems: 3, items: text(24) },
    opportunities: { type: "array", minItems: 2, maxItems: 3, items: object(opportunityProperties) },
    solutions: { type: "array", minItems: 2, maxItems: 6, items: object(solutionProperties) },
    experiments: { type: "array", minItems: 2, maxItems: 6, items: object(experimentProperties) },
  },
  required: ["subjectLabel", "goal", "columns", "opportunities", "solutions", "experiments"],
};
export const systemInstruction = `Show a selective opportunity solution tree in Teresa Torres's four levels: desired outcome, customer needs/pain points/desires, proposed solutions, and tests of their assumptions. Give subjectLabel of 1–24 characters naming the desired-outcome role, goal of 1–48 characters, and exactly three columns headings of 1–24 characters for opportunities, solutions and assumption tests. Give 2–3 opportunities with exact internal id of 1–24 and title of 1–42 characters stating a customer need, pain point or desire. Give 2–6 solutions, exactly one or two per opportunity, with exact id of 1–24, group naming its exact opportunity id, and title of 1–42 characters. Give 2–6 experiments, exactly one per solution, with group naming its exact solution id, title of 1–32 naming a test method and description of 1–64 stating the specific assumption tested. Preserve supplied memberships and source order within each parent. Tests concern assumptions, not automatic validation of an entire solution. Links show exploration hypotheses, never guaranteed causation, completed research or observed results. Use specific informative wording; never invent evidence, amounts, percentages or dates. Mark illustrative discovery content in subtext. ${presentationInstruction("that names the discovery focus")}`;
export const options = {
  ...Object.fromEntries(["cardShape", "borderWeight", "shadow", "finish", "typography", "spacing"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Opportunity branch accent", optional: true },
};

function validateRecords(value, field, properties, min, max) {
  requireList(value, field, { min, max, noun: field });
  return value.map((record, index) => {
    const path = `${field}[${index}]`;
    requireKnownFields(record, path, properties);
    return Object.fromEntries(Object.entries(properties).map(([key, schema]) => [key, ["id", "group"].includes(key) ? requiredExactText(record[key], `${path}.${key}`, { max: schema.maxLength }) : requiredText(record[key], `${path}.${key}`, { max: schema.maxLength })]));
  });
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.columns, "columns", { min: 3, max: 3, noun: "role headings" });
  const columns = value.columns.map((column, index) => requiredText(column, `columns[${index}]`, { max: 24 }));
  requireDistinctText(columns, "role headings");
  const opportunities = validateRecords(value.opportunities, "opportunities", opportunityProperties, 2, 3);
  const solutions = validateRecords(value.solutions, "solutions", solutionProperties, 2, 6);
  const experiments = validateRecords(value.experiments, "experiments", experimentProperties, 2, 6);
  const opportunityIds = new Set(opportunities.map(record => record.id));
  const solutionIds = new Set(solutions.map(record => record.id));
  if (opportunityIds.size !== opportunities.length || solutionIds.size !== solutions.length || new Set([...opportunityIds, ...solutionIds]).size !== opportunities.length + solutions.length) throw new TypeError("Opportunity and solution ids must be distinct exact identifiers");
  for (const solution of solutions) if (!opportunityIds.has(solution.group)) throw new TypeError(`Solution ${solution.id} refers to unknown opportunity ${solution.group}`);
  for (const opportunity of opportunities) {
    const count = solutions.filter(solution => solution.group === opportunity.id).length;
    if (count < 1 || count > 2) throw new TypeError(`Opportunity ${opportunity.id} must own one or two supplied solutions`);
  }
  for (const experiment of experiments) if (!solutionIds.has(experiment.group)) throw new TypeError(`Experiment refers to unknown solution ${experiment.group}`);
  if (experiments.length !== solutions.length || new Set(experiments.map(experiment => experiment.group)).size !== solutions.length) throw new TypeError("Every solution must own exactly one supplied assumption test");
  return {
    ...presentationText(value),
    subjectLabel: requiredText(value.subjectLabel, "subjectLabel", { max: 24 }),
    goal: requiredText(value.goal, "goal", { max: 48 }),
    columns,
    opportunities,
    solutions,
    experiments,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options }) {
  const layout = layoutOpportunityTests(parameters, measureText, options);
  return { body: React.createElement(OpportunityTestsBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, responseSchema, systemInstruction, options, validate, render };
