import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireObject,
  requiredText,
  validCategorizedCauses,
} from "svgdiagram-ai/kit";
import { FinWedgeFishboneBody, layoutFinWedgeFishbone } from "./fishbone-fin-wedge-causes.jsx";

export const id = "fishbone-fin-wedge-causes";

const LIMITS = Object.freeze({
  categories: { min: 2, max: 6 },
  causesPerCategory: { min: 0, max: 3 },
  causes: { min: 0, max: 18 },
  effect: 34,
  effectDescription: 56,
  name: 22,
  label: 26,
  description: 74,
});

export const systemInstruction = `Show a cause-and-effect analysis as a sculpted fishbone diagram: one effect in the rounded triangular head at the right of a continuous filleted spine, ${LIMITS.categories.min}–${LIMITS.categories.max} cause categories as numbered rounded fin wedges above and below the spine, and ${LIMITS.causesPerCategory.min}–${LIMITS.causesPerCategory.max} causes per category staggered along each fin's diagonal edge. It suits root-cause workshops, operational postmortems, onboarding friction analyses, and defect investigations across any domain.
effect is an object with label (1 to ${LIMITS.effect} characters naming the problem or outcome) and optional description (1 to ${LIMITS.effectDescription} characters).
categories holds ${LIMITS.categories.min} to ${LIMITS.categories.max} distinct category names (1 to ${LIMITS.name} characters each) in the order the request lists them. Category numbers (01, 02, ...) derive automatically; do not prefix category names with numbers.
causes holds ${LIMITS.causes.min} to ${LIMITS.causes.max} cause records (${LIMITS.causesPerCategory.min} to ${LIMITS.causesPerCategory.max} per category) in supplied order. Each cause has category (copied exactly from categories), label (short cause heading, 1 to ${LIMITS.label} characters), and description (concise explanation of how it contributes, 1 to ${LIMITS.description} characters). Keep a category empty when no causes are supplied; never invent causes to fill a fin. Cause labels are distinct within a category, and a supplied cause may appear in multiple relevant categories. When brainstorming possible causes, identify them in subtext as hypotheses to investigate, never as established findings. Never invent numbers, percentages, durations, or root-cause rankings. ${presentationInstruction("that names the effect or problem being analyzed")}`;

const effectSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.effect },
    description: { type: "string", minLength: 1, maxLength: LIMITS.effectDescription },
  },
  required: ["label"],
};

const causeSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    category: { type: "string", minLength: 1, maxLength: LIMITS.name },
    label: { type: "string", minLength: 1, maxLength: LIMITS.label },
    description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  },
  required: ["category", "label", "description"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    effect: effectSchema,
    categories: {
      type: "array",
      minItems: LIMITS.categories.min,
      maxItems: LIMITS.categories.max,
      items: { type: "string", minLength: 1, maxLength: LIMITS.name },
    },
    causes: {
      type: "array",
      minItems: LIMITS.causes.min,
      maxItems: LIMITS.causes.max,
      items: causeSchema,
    },
  },
  required: ["effect", "categories", "causes"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.effect, "effect");
  requireKnownFields(value.effect, "effect", effectSchema.properties);
  const effectDescription = optionalText(value.effect.description, "effect.description", { max: LIMITS.effectDescription });
  const effect = {
    label: requiredText(value.effect.label, "effect.label", { max: LIMITS.effect }),
    ...(effectDescription !== undefined ? { description: effectDescription } : {}),
  };
  const { categories, causes } = validCategorizedCauses(value, LIMITS, (cause, field) => {
    requireKnownFields(cause, field, causeSchema.properties);
    return {
      description: requiredText(cause.description, `${field}.description`, { max: LIMITS.description }),
    };
  });
  return {
    ...presentationText(value),
    effect,
    categories,
    causes,
  };
}

export function render({ title, subtext, effect, categories, causes }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutFinWedgeFishbone({ effect, categories, causes }, measureText, renderOptions, localize);
  return {
    body: React.createElement(FinWedgeFishboneBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
