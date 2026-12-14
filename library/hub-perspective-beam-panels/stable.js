import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { PerspectiveBeamPanelsBody, layoutPerspectiveBeamPanels } from "./hub-perspective-beam-panels.jsx";

export const id = "hub-perspective-beam-panels";

const LIMITS = Object.freeze({
  minBranches: 6,
  maxBranches: 8,
  hubLabel: 24,
  label: 24,
  description: 92,
});

const hubProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.hubLabel },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

const branchProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction =
  "Show six or eight symmetrical capabilities, domains, or pillars radiating from a central octagonal hub via shaded 3D perspective beams " +
  "into stacked left and right horizontal panels with outer hexagonal icon badges. The first half fills the left column top-to-bottom; " +
  "the second half fills the right column top-to-bottom. " +
  `Give a hub with a concise label (1–${LIMITS.hubLabel} characters) and a supported icon, plus 6 or 8 branches (must be an even count: 6 or 8), ` +
  `each with a distinct label (1–${LIMITS.label} characters), a specific, informative description (1–${LIMITS.description} characters), and a supported icon. ` +
  "Preserve the supplied order and wording; never invent metrics, dates, or extra items to pad an odd list. " +
  "Icons: use a fitting Tabler icon such as tabler:cpu, tabler:shield-lock, tabler:git-branch, tabler:activity, tabler:database or tabler:code, " +
  "or a supported thesvg-color logo (-light variant when available) for a named product, company or technology. " +
  presentationInstruction("that names the central hub and radiating capabilities");

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: {
      type: "object",
      additionalProperties: false,
      properties: hubProperties,
      required: ["label", "icon"],
    },
    branches: {
      type: "array",
      minItems: LIMITS.minBranches,
      maxItems: LIMITS.maxBranches,
      items: {
        type: "object",
        additionalProperties: false,
        properties: branchProperties,
        required: ["label", "description", "icon"],
      },
    },
  },
  required: ["hub", "branches"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

function validBranch(branch, index) {
  const field = `branches[${index}]`;
  requireObject(branch, field);
  requireKnownFields(branch, field, branchProperties);
  return {
    label: requiredText(branch.label, `${field}.label`, { max: LIMITS.label }),
    description: requiredText(branch.description, `${field}.description`, { max: LIMITS.description }),
    icon: requiredIcon(branch.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.hub, "hub");
  requireKnownFields(value.hub, "hub", hubProperties);
  const hub = {
    label: requiredText(value.hub.label, "hub.label", { max: LIMITS.hubLabel }),
    icon: requiredIcon(value.hub.icon, "hub.icon"),
  };

  const branches = requireList(value.branches, "branches", {
    min: LIMITS.minBranches,
    max: LIMITS.maxBranches,
    noun: "branches",
  }).map(validBranch);
  if (branches.length % 2 !== 0) {
    throw new TypeError(`branches must contain an even number of items (6 or 8) for symmetrical left/right beams; got ${branches.length}`);
  }
  requireDistinctText(branches.map((b) => b.label), "Branch labels");

  return { ...presentationText(value), hub, branches };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutPerspectiveBeamPanels(parameters, measureText);
  return {
    body: React.createElement(PerspectiveBeamPanelsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
