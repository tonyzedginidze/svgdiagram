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
import { TwistedCrossoverBandsBody, layoutTwistedCrossoverBands } from "./comparison-twisted-crossover-bands.jsx";

export const id = "comparison-twisted-crossover-bands";

const LIMITS = Object.freeze({
  entries: [3, 4],
  sideLabel: 26,
  title: 22,
  description: 68,
});

export const systemInstruction = `Show a two-sided comparison as opposing stacks of ${LIMITS.entries[0]}–${LIMITS.entries[1]} horizontal tonal-ramp bands sweeping inward and twisting over-and-under through a central crossover nexus. It suits before/after shifts, legacy vs modern operating models, opposing strategic motions, and contrasting capability sets. left and right each hold one side with label (short side heading, up to ${LIMITS.sideLabel} characters) and entries (${LIMITS.entries[0]}–${LIMITS.entries[1]} items, matching count on both sides). Each entry has title (short heading inside the band, up to ${LIMITS.title} characters), description (concise explanation inside the band, up to ${LIMITS.description} characters), and icon (a Tabler icon anchored at the inner shoulder, such as tabler:database, tabler:mail, tabler:chart-bar, or tabler:rocket). ${presentationInstruction("that names the two-sided comparison or shift")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const entrySchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.title),
    description: textSchema(LIMITS.description),
    icon: textSchema(48),
  },
  required: ["title", "description", "icon"],
  additionalProperties: false,
};

const sideSchema = {
  type: "object",
  properties: {
    label: textSchema(LIMITS.sideLabel),
    entries: { type: "array", items: entrySchema, minItems: LIMITS.entries[0], maxItems: LIMITS.entries[1] },
  },
  required: ["label", "entries"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    left: sideSchema,
    right: sideSchema,
  },
  required: ["left", "right"],
  additionalProperties: false,
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

function validateSide(value, name) {
  requireObject(value, name);
  requireKnownFields(value, name, sideSchema.properties);
  const label = requiredText(value.label, `${name}.label`, { max: LIMITS.sideLabel });
  requireList(value.entries, `${name}.entries`, { min: LIMITS.entries[0], max: LIMITS.entries[1], noun: `${name} entries` });
  const entries = value.entries.map((entry, index) => {
    const field = `${name}.entries[${index}]`;
    requireObject(entry, field);
    requireKnownFields(entry, field, entrySchema.properties);
    return {
      title: requiredText(entry.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(entry.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(entry.icon, `${field}.icon`),
    };
  });
  requireDistinctText(entries.map((entry) => entry.title), `${name}.entries.title`);
  return { label, entries };
}

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);
  const left = validateSide(v.left, "left");
  const right = validateSide(v.right, "right");
  if (left.entries.length !== right.entries.length) {
    throw new TypeError(`left.entries (${left.entries.length}) and right.entries (${right.entries.length}) must have the same count`);
  }
  return {
    ...presentationText(v),
    left,
    right,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutTwistedCrossoverBands(parameters, measureText, renderOptions);
  return {
    body: React.createElement(TwistedCrossoverBandsBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
