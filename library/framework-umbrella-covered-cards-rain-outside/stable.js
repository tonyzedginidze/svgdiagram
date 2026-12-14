import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText, requireKnownFields,
  requireList, requiredText,
} from "svgdiagram-ai/kit";
import { UmbrellaBody, layoutUmbrella } from "./framework-umbrella-covered-cards-rain-outside.jsx";

export const id = "framework-umbrella-covered-cards-rain-outside";

const LIMITS = Object.freeze({ name: 30, branches: [2, 7], externals: 3, label: 20, description: 36, missingLabel: 26 });

const branchProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};
const externalProperties = { label: { type: "string", minLength: 1, maxLength: LIMITS.label } };

export const systemInstruction = `Show what one name covers as an umbrella: the canopy carries the name, every covered item stands dry beneath it under its own panel, and anything left out stands outside in the rain. Suits an umbrella brand and its sub-brands, what a policy or contract covers and excludes, the initiatives of a programme or the teams under one function.
Give name, the umbrella itself, in 1–${LIMITS.name} characters. Give ${LIMITS.branches[0]} to ${LIMITS.branches[1]} branches, the covered items in the supplied order, each with a label of 1–${LIMITS.label} characters and, optionally, a description of 1–${LIMITS.description} characters saying what it is; give a description on every branch or on none. When the request names things that are explicitly not covered, give up to ${LIMITS.externals} externals, each with a label of 1–${LIMITS.label} characters, together with missingLabel, a heading of 1–${LIMITS.missingLabel} characters for them in the request's terms (such as Not covered or Sold separately); give both or neither, and never invent an exclusion. Keep every supplied item on the side the request puts it: never move an item under or out of the umbrella. ${presentationInstruction("that names what the umbrella is")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    name: { type: "string", minLength: 1, maxLength: LIMITS.name },
    branches: { type: "array", minItems: LIMITS.branches[0], maxItems: LIMITS.branches[1], items: { type: "object", additionalProperties: false, properties: branchProperties, required: ["label"] } },
    externals: { type: "array", minItems: 1, maxItems: LIMITS.externals, items: { type: "object", additionalProperties: false, properties: externalProperties, required: ["label"] } },
    missingLabel: { type: "string", minLength: 1, maxLength: LIMITS.missingLabel },
  },
  required: ["name", "branches"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const branches = requireList(value.branches, "branches", { min: LIMITS.branches[0], max: LIMITS.branches[1], noun: "covered items" }).map((branch, index) => {
    const field = `branches[${index}]`;
    requireKnownFields(branch, field, branchProperties);
    const description = optionalText(branch.description, `${field}.description`, { max: LIMITS.description });
    return { label: requiredText(branch.label, `${field}.label`, { max: LIMITS.label }), ...(description !== undefined && { description }) };
  });
  requireAllOrNone(branches, "description", "Give a description on every branch or on none");
  if ((value.externals === undefined) !== (value.missingLabel === undefined)) throw new TypeError("Give externals and missingLabel together, or neither");
  const outside = value.externals === undefined ? {} : {
    externals: requireList(value.externals, "externals", { min: 1, max: LIMITS.externals, noun: "uncovered items" }).map((external, index) => {
      requireKnownFields(external, `externals[${index}]`, externalProperties);
      return { label: requiredText(external.label, `externals[${index}].label`, { max: LIMITS.label }) };
    }),
    missingLabel: requiredText(value.missingLabel, "missingLabel", { max: LIMITS.missingLabel }),
  };
  requireDistinctText([...branches, ...(outside.externals ?? [])].map((item) => item.label), "item labels");
  return { ...presentationText(value), name: requiredText(value.name, "name", { max: LIMITS.name }), branches, ...outside };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutUmbrella(parameters, measureText, options);
  return {
    body: React.createElement(UmbrellaBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
