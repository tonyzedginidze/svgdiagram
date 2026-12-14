import React from "react";
import { DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredExactText, requiredIcon, requiredText } from "svgdiagram-ai/kit";
import { SourceFanBody, layoutSourceFan } from "./framework-source-fan-tagged-branch-fields.jsx";

export const id = "framework-source-fan-tagged-branch-fields";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const subjectProperties = { title: text(38), description: text(72), icon: text(64) };
const branchProperties = { name: text(32), title: text(64), description: text(80), label: text(28) };
const headingProperties = { subjectLabel: text(24), branchLabel: text(28), detailLabel: text(32) };
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...headingProperties,
    subject: { type: "object", additionalProperties: false, properties: subjectProperties, required: ["title", "description", "icon"] },
    branches: { type: "array", minItems: 3, maxItems: 4, items: { type: "object", additionalProperties: false, properties: branchProperties, required: ["name", "title", "label"] } },
  },
  required: ["subjectLabel", "branchLabel", "detailLabel", "subject", "branches"],
};
export const systemInstruction = `Show one shared source adapted separately for three or four named branches, such as an offer tailored to audiences with their channels, a platform packaged into tiers with their prices, a policy applied per region with its owner, or a program adapted per cohort with its format. Give subjectLabel up to 24 characters as the heading over the shared source, branchLabel up to 28 as the heading over the branch names with their tags, and detailLabel up to 32 as the heading over the tailored details, each naming that role in the request's own terms (such as Shared offer, Audience · channel, Tailored message). Give subject with title up to 38 characters naming the shared source, description up to 72 explaining what every branch has in common, and a fitting Tabler icon such as tabler:route or tabler:stack-2; use thesvg-color logos for named products or companies. Give three to four branches in supplied order. Each branch owns name up to 32 characters naming exactly whom or what it serves, title up to 64 holding that branch's tailored heading, independently optional description up to 80 providing its tailored detail, and label up to 28 for its short tag (channel, price, owner, format). Preserve every exact branch name, its title/tag pairing and omitted detail. Do not combine independent lists into branches. Branch names are distinct; repeated tags and titles across different branches are valid. All branches adapt the one subject rather than introducing independent subjects. Widening branch geometry groups the plan; it does not encode size, conversion, priority, chronology or expected return. Use request facts and your own knowledge for concise specific text. Never invent observations, findings, quantities, prices, dates, commitments, returns or achieved outcomes. Identify illustrative plans visibly in presentation text. ${presentationInstruction("that names the shared source and how it is adapted per branch")}`;
const STYLE_KEYS = ["cardShape", "cardFill", "borderWeight", "shadow", "finish", "typography", "spacing", "colors", "palette", "iconShape", "iconSize", "iconPaint", "iconShell"];
// Tinted fine-bordered fields keep each branch distinct from the white plan behind it.
export const options = {
  ...Object.fromEntries(STYLE_KEYS.map(key => [key, DESIGN_STYLE_OPTIONS[key]])),
  cardFill: { ...DESIGN_STYLE_OPTIONS.cardFill, default: "tinted" },
  borderWeight: { ...DESIGN_STYLE_OPTIONS.borderWeight, default: "fine" },
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const headings = Object.fromEntries(Object.entries(headingProperties).map(([key, schema]) => [key, requiredText(value[key], key, { max: schema.maxLength })]));
  requireKnownFields(value.subject, "subject", subjectProperties);
  const subject = { title: requiredText(value.subject.title, "subject.title", { max: 38 }), description: requiredText(value.subject.description, "subject.description", { max: 72 }), icon: requiredIcon(value.subject.icon, "subject.icon") };
  requireList(value.branches, "branches", { min: 3, max: 4, noun: "branches" });
  const branches = value.branches.map((branch, index) => {
    const field = `branches[${index}]`;
    requireKnownFields(branch, field, branchProperties);
    const description = optionalText(branch.description, `${field}.description`, { max: 80 });
    return { name: requiredExactText(branch.name, `${field}.name`, { max: 32 }), title: requiredText(branch.title, `${field}.title`, { max: 64 }), ...(description !== undefined && { description }), label: requiredText(branch.label, `${field}.label`, { max: 28 }) };
  });
  requireDistinctText(branches.map(branch => branch.name), "branch names");
  return { ...presentationText(value), ...headings, subject, branches };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutSourceFan(parameters, measureText, options);
  return { body: React.createElement(SourceFanBody, { layout, options }), width: layout.width, height: layout.height, text: { title: parameters.title, subtext: parameters.subtext } };
}

export default { id, responseSchema, systemInstruction, options, validate, render };
