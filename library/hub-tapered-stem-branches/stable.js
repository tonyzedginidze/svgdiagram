import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireAllOrNone,
  requireDistinctText, requireKnownFields, requireList, requireObject, requiredIcon, requiredNumber, requiredText, sharesOf,
} from "svgdiagram-ai/kit";
import { MIN_SHARE, TaperedStemBranchesBody, layoutTaperedStemBranches } from "./hub-tapered-stem-branches.jsx";

export const id = "hub-tapered-stem-branches";

const LIMITS = Object.freeze({
  branches: { min: 3, max: 6 },
  hubTitle: 28,
  title: 24,
  description: 72,
  prefix: 4,
  unit: 12,
  minValue: 0.0001,
  maxValue: 1e12,
});

const hubProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.hubTitle },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

const branchProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
  value: {
    type: "number",
    minimum: LIMITS.minValue,
    maximum: LIMITS.maxValue,
    description: "The supplied positive amount this branch receives from the hub, in the common unit before display formatting, such as 1.25 for $1.25M. Supply for every branch or for none.",
  },
};

export const systemInstruction = `Show one source distributing into ${LIMITS.branches.min} to ${LIMITS.branches.max} outcomes: a source disc at the top pours into tapered stems that leave it side by side, run together for a moment and then swell into one round icon disc per branch, each with its title, optional amount and share, and description beside it. Use for a budget split across channels, headcount across teams, traffic across sources, revenue across products, or effort across workstreams.
Give the hub a title of 1 to ${LIMITS.hubTitle} characters naming what is distributed and an icon. Give the branches in the order to draw them from left to right, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what that branch covers, and an icon. ${NODE_ICON_INSTRUCTION}
Only when the request supplies a positive amount for every branch, give each branch its value, with the common prefix (such as $) and unit (such as M, hours or visits) when supplied; each stem's width where it leaves the source is then its exact share of the total, and the total and shares are derived from the values. Every branch needs at least ${Math.round(MIN_SHARE * 100)}% of the total. Without supplied amounts the stems are equal; never invent values, shares, a prefix or a unit, and copy supplied numbers exactly.
${presentationInstruction("that names what is distributed")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: { type: "object", additionalProperties: false, properties: hubProperties, required: ["title", "icon"] },
    prefix: { type: "string", maxLength: LIMITS.prefix, description: "The supplied currency or marker before every value, such as $. Omit when none is supplied." },
    unit: { type: "string", maxLength: LIMITS.unit, description: "The supplied common unit after every value, including any magnitude word, such as M or hours. Omit when none is supplied." },
    branches: {
      type: "array",
      minItems: LIMITS.branches.min,
      maxItems: LIMITS.branches.max,
      items: { type: "object", additionalProperties: false, properties: branchProperties, required: ["title", "description", "icon"] },
    },
  },
  required: ["hub", "branches"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function validBranch(branch, index) {
  const field = `branches[${index}]`;
  requireObject(branch, field);
  requireKnownFields(branch, field, branchProperties);
  return {
    title: requiredText(branch.title, `${field}.title`, { max: LIMITS.title }),
    description: requiredText(branch.description, `${field}.description`, { max: LIMITS.description }),
    icon: requiredIcon(branch.icon, `${field}.icon`),
    ...(branch.value !== undefined && { value: requiredNumber(branch.value, `${field}.value`, { min: LIMITS.minValue, max: LIMITS.maxValue }) }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.hub, "hub");
  requireKnownFields(value.hub, "hub", hubProperties);
  const hub = { title: requiredText(value.hub.title, "hub.title", { max: LIMITS.hubTitle }), icon: requiredIcon(value.hub.icon, "hub.icon") };
  const branches = requireList(value.branches, "branches", { ...LIMITS.branches, noun: "branches" }).map(validBranch);
  requireDistinctText(branches.map((branch) => branch.title), "branch titles");
  requireAllOrNone(branches, "value", "branches[].value must be supplied for every branch or for none");
  const scaled = branches[0].value !== undefined;
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  if (!scaled && (prefix !== undefined || unit !== undefined)) throw new TypeError("prefix and unit need a value on every branch");
  if (scaled) {
    const shares = sharesOf(branches.map((branch) => branch.value));
    const smallest = shares.findIndex((share) => share < MIN_SHARE);
    if (smallest >= 0) throw new TypeError(`branches[${smallest}].value is under ${Math.round(MIN_SHARE * 100)}% of the total, too thin a stem to draw; every branch needs at least that share`);
  }
  return {
    ...presentationText(value),
    hub,
    ...(prefix !== undefined && { prefix }),
    ...(unit !== undefined && { unit }),
    branches,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTaperedStemBranches(parameters, measureText, options, localize);
  return {
    body: React.createElement(TaperedStemBranchesBody, { layout, options, hubIcon: parameters.hub.icon, icons: parameters.branches.map((branch) => branch.icon) }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
