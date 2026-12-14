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
import { DualWingBowtieBody, layoutDualWingBowtie } from "./framework-dual-wing-bowtie.jsx";

export const id = "framework-dual-wing-bowtie";

const LIMITS = Object.freeze({
  rings: 2,
  branches: [2, 3],
  hubTitle: 18,
  hubDescription: 48,
  ringTitle: 24,
  ringDescription: 96,
  wingTitle: 16,
  wingDescription: 64,
  branchLabel: 24,
});

export const systemInstruction = `Show a concentric dual-wing bowtie diagram centered on one focal core medallion, framed by upper and lower context arcs and flanked by mirrored left and right flared wings (each with an inner wedge and ${LIMITS.branches[0]}–${LIMITS.branches[1]} outer branches). It suits bowtie risk/control frameworks, transformation models, input-to-outcome systems, and dual-sided operating engines. hub holds the central focal point with title (up to ${LIMITS.hubTitle} characters), description (concise phrase, up to ${LIMITS.hubDescription} characters), and icon (a Tabler icon such as tabler:arrows-exchange, tabler:shield-check, or tabler:target-arrow). rings holds exactly ${LIMITS.rings} framing context arcs (first upper, second lower), each with title (up to ${LIMITS.ringTitle} characters) and description (up to ${LIMITS.ringDescription} characters). left and right each hold one wing with title (short inner-wedge heading, up to ${LIMITS.wingTitle} characters), description (concise inner-wedge text, up to ${LIMITS.wingDescription} characters), and branches (${LIMITS.branches[0]}–${LIMITS.branches[1]} outer wing segments, each with label up to ${LIMITS.branchLabel} characters and a Tabler icon). ${presentationInstruction("that names the dual-wing framework or focal model")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const hubSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.hubTitle),
    description: textSchema(LIMITS.hubDescription),
    icon: textSchema(48),
  },
  required: ["title", "description", "icon"],
  additionalProperties: false,
};

const ringSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.ringTitle),
    description: textSchema(LIMITS.ringDescription),
  },
  required: ["title", "description"],
  additionalProperties: false,
};

const branchSchema = {
  type: "object",
  properties: {
    label: textSchema(LIMITS.branchLabel),
    icon: textSchema(48),
  },
  required: ["label", "icon"],
  additionalProperties: false,
};

const wingSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.wingTitle),
    description: textSchema(LIMITS.wingDescription),
    branches: { type: "array", items: branchSchema, minItems: LIMITS.branches[0], maxItems: LIMITS.branches[1] },
  },
  required: ["title", "description", "branches"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: hubSchema,
    rings: { type: "array", items: ringSchema, minItems: LIMITS.rings, maxItems: LIMITS.rings },
    left: wingSchema,
    right: wingSchema,
  },
  required: ["hub", "rings", "left", "right"],
  additionalProperties: false,
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

function validateWing(value, name) {
  requireObject(value, name);
  requireKnownFields(value, name, wingSchema.properties);
  requireList(value.branches, `${name}.branches`, { min: LIMITS.branches[0], max: LIMITS.branches[1], noun: "wing branches" });
  const branches = value.branches.map((branch, index) => {
    const field = `${name}.branches[${index}]`;
    requireObject(branch, field);
    requireKnownFields(branch, field, branchSchema.properties);
    return {
      label: requiredText(branch.label, `${field}.label`, { max: LIMITS.branchLabel }),
      icon: requiredIcon(branch.icon, `${field}.icon`),
    };
  });
  requireDistinctText(branches.map((branch) => branch.label), `${name}.branches.label`);
  return {
    title: requiredText(value.title, `${name}.title`, { max: LIMITS.wingTitle }),
    description: requiredText(value.description, `${name}.description`, { max: LIMITS.wingDescription }),
    branches,
  };
}

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);
  requireObject(v.hub, "hub");
  requireKnownFields(v.hub, "hub", hubSchema.properties);
  const hub = {
    title: requiredText(v.hub.title, "hub.title", { max: LIMITS.hubTitle }),
    description: requiredText(v.hub.description, "hub.description", { max: LIMITS.hubDescription }),
    icon: requiredIcon(v.hub.icon, "hub.icon"),
  };
  requireList(v.rings, "rings", { min: LIMITS.rings, max: LIMITS.rings, noun: "context arcs" });
  const rings = v.rings.map((ring, index) => {
    const field = `rings[${index}]`;
    requireObject(ring, field);
    requireKnownFields(ring, field, ringSchema.properties);
    return {
      title: requiredText(ring.title, `${field}.title`, { max: LIMITS.ringTitle }),
      description: requiredText(ring.description, `${field}.description`, { max: LIMITS.ringDescription }),
    };
  });
  requireDistinctText(rings.map((ring) => ring.title), "rings.title");
  const left = validateWing(v.left, "left");
  const right = validateWing(v.right, "right");
  return {
    ...presentationText(v),
    hub,
    rings,
    left,
    right,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutDualWingBowtie(parameters, measureText, renderOptions);
  return {
    body: React.createElement(DualWingBowtieBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
