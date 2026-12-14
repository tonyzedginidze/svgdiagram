import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { FountainJetArrowsBody, layoutFountainJetArrows } from "./flow-fountain-jet-arrows.jsx";

export const id = "flow-fountain-jet-arrows";

const LIMITS = Object.freeze({
  branches: 4,
  hubLabel: 28,
  hubDescription: 48,
  label: 24,
  description: 84,
});

export const systemInstruction = `Show one shared source or platform diverging into exactly ${LIMITS.branches} streams as a symmetrical fountain jet of curved arrows rising from a central origin plinth and arching outward left and right across two heights, paired with four flanking callouts. It suits platform-to-product architectures, multi-channel distribution, shared-core outcomes, and strategic fan-out models.
hub is an object naming the shared origin at the base of the trunk, with label (1 to ${LIMITS.hubLabel} characters) and optional description (1 to ${LIMITS.hubDescription} characters).
branches holds exactly ${LIMITS.branches} distinct diverging streams (upper-left, upper-right, lower-left, lower-right). Each branch has label (short 1–3 word heading, up to ${LIMITS.label} characters), description (concise explanation, up to ${LIMITS.description} characters), and icon (a fitting Tabler icon such as tabler:chart-bar, tabler:bell-ringing, tabler:receipt, or tabler:cpu). Stream numbers (01–04) derive automatically; do not prefix labels with numbers. Never invent numbers, dates, or percentages. ${presentationInstruction("that names the diverging flow or architecture")}`;

const hubSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.hubLabel },
    description: { type: "string", minLength: 1, maxLength: LIMITS.hubDescription },
  },
  required: ["label"],
};

const branchSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.label },
    description: { type: "string", minLength: 1, maxLength: LIMITS.description },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["label", "description", "icon"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: hubSchema,
    branches: {
      type: "array",
      minItems: LIMITS.branches,
      maxItems: LIMITS.branches,
      items: branchSchema,
    },
  },
  required: ["hub", "branches"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.hub, "hub");
  requireKnownFields(value.hub, "hub", hubSchema.properties);
  const hubDescription = optionalText(value.hub.description, "hub.description", { max: LIMITS.hubDescription });
  const hub = {
    label: requiredText(value.hub.label, "hub.label", { max: LIMITS.hubLabel }),
    ...(hubDescription !== undefined ? { description: hubDescription } : {}),
  };

  const rawBranches = requireList(value.branches, "branches", {
    min: LIMITS.branches,
    max: LIMITS.branches,
    noun: "diverging branches",
  });
  const branches = rawBranches.map((b, index) => {
    const field = `branches[${index}]`;
    requireObject(b, field);
    requireKnownFields(b, field, branchSchema.properties);
    return {
      label: requiredText(b.label, `${field}.label`, { max: LIMITS.label }),
      description: requiredText(b.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(b.icon, `${field}.icon`),
    };
  });
  requireDistinctText(branches.map((b) => b.label), "branches.label");

  return {
    ...presentationText(value),
    hub,
    branches,
  };
}

export function render({ title, subtext, hub, branches }, { measureText, options: renderOptions }) {
  const layout = layoutFountainJetArrows({ hub, branches }, measureText, renderOptions);
  return {
    body: React.createElement(FountainJetArrowsBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
