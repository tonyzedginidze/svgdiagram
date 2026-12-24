import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { RugLumpsBody, layoutRugLumps } from "./framework-rug-lumps-hidden-issues.jsx";

export const id = "framework-rug-lumps-hidden-issues";

const LIMITS = Object.freeze({ issues: { min: 3, max: 8 }, label: 28, unit: 16, valueLabel: 24, value: 1000000, ageMonths: 120 });

export const systemInstruction = `Show ${LIMITS.issues.min} to ${LIMITS.issues.max} hidden issues as lumps under one rug on an isometric floor: each lump's height is the issue's size on one linear scale and its footprint area is how many months it has been hidden, so old issues spread wide. Use for problems kept out of sight that grow with time: technical debt, open audit findings, deferred maintenance, unresolved complaints, postponed compliance work.
Give valueLabel, 1 to ${LIMITS.valueLabel} characters naming what the size measures (such as Effort to fix or Estimated cost), and unit, 1 to ${LIMITS.unit} characters, the plural unit every size shares (such as days or k USD).
Give the issues in the request's order, each with a label of 1 to ${LIMITS.label} characters naming the issue specifically, value, its size as a positive number up to ${LIMITS.value} in that unit, and ageMonths, the whole months it has been hidden, from 1 to ${LIMITS.ageMonths}. Take sizes and ages only from the request; never invent numbers. Placement shows list order only.
${presentationInstruction("that names what has been hidden")}`;

const issueProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.value, description: "Size of the issue in the shared unit, such as 34 for 34 days." },
  ageMonths: { type: "integer", minimum: 1, maximum: LIMITS.ageMonths, description: "Whole months the issue has been hidden, such as 30." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    issues: {
      type: "array", minItems: LIMITS.issues.min, maxItems: LIMITS.issues.max,
      items: { type: "object", additionalProperties: false, properties: issueProperties, required: ["label", "value", "ageMonths"] },
    },
  },
  required: ["valueLabel", "unit", "issues"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function validIssue(issue, index) {
  const path = `issues[${index}]`;
  requireKnownFields(issue, path, issueProperties);
  const value = requiredNumber(issue.value, `${path}.value`, { min: 0, max: LIMITS.value });
  if (value === 0) throw new TypeError(`${path}.value must be greater than 0`);
  return {
    label: requiredText(issue.label, `${path}.label`, { max: LIMITS.label }),
    value,
    ageMonths: requiredNumber(issue.ageMonths, `${path}.ageMonths`, { min: 1, max: LIMITS.ageMonths, integer: true }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const issues = requireList(value.issues, "issues", { ...LIMITS.issues, noun: "issues" }).map(validIssue);
  requireDistinctText(issues.map((issue) => issue.label), "issue labels");
  return {
    ...presentationText(value),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    unit: requiredText(value.unit, "unit", { max: LIMITS.unit }),
    issues,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRugLumps(parameters, measureText, options, localize);
  return { body: React.createElement(RugLumpsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
