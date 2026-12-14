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
import { VerticalOrigamiRibbonBody, layoutVerticalOrigamiRibbon } from "./steps-vertical-origami-ribbon.jsx";

export const id = "steps-vertical-origami-ribbon";

const LIMITS = Object.freeze({
  steps: [4, 6],
  anchorTitle: 24,
  anchorDescription: 92,
  stepTitle: 24,
  stepDescription: 52,
});

export const systemInstruction = `Show a sequential workflow of ${LIMITS.steps[0]}–${LIMITS.steps[1]} stages as a continuous vertical accordion-folded origami ribbon zig-zagging top-to-bottom from a swallowtail entry tail on the top-left to a pointed arrowhead exit on the bottom-right, flanked by starting trigger and final outcome cards. It suits procurement approvals, release pipelines, customer onboarding, and sequential operational handoffs. subject holds the top-left starting trigger with title (up to ${LIMITS.anchorTitle} characters) and description (up to ${LIMITS.anchorDescription} characters). outcome holds the bottom-right final deliverable with title (up to ${LIMITS.anchorTitle} characters) and description (up to ${LIMITS.anchorDescription} characters). steps holds ${LIMITS.steps[0]}–${LIMITS.steps[1]} ordered stages from top to bottom, each with title (up to ${LIMITS.stepTitle} characters), description (short one-line subtitle inside the ribbon bar, up to ${LIMITS.stepDescription} characters), and icon (a Tabler icon such as tabler:briefcase, tabler:shield-check, tabler:file-text, tabler:calculator, tabler:users-group, or tabler:chart-bar). Step numbers (01, 02, ...) derive automatically; do not prefix titles with numbers. Never invent numbers or percentages not in the request. ${presentationInstruction("that names the workflow")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const anchorSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.anchorTitle),
    description: textSchema(LIMITS.anchorDescription),
  },
  required: ["title", "description"],
  additionalProperties: false,
};

const stepSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.stepTitle),
    description: textSchema(LIMITS.stepDescription),
    icon: textSchema(48),
  },
  required: ["title", "description", "icon"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    subject: anchorSchema,
    outcome: anchorSchema,
    steps: { type: "array", items: stepSchema, minItems: LIMITS.steps[0], maxItems: LIMITS.steps[1] },
  },
  required: ["subject", "outcome", "steps"],
  additionalProperties: false,
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

function validateAnchor(anchor, field) {
  requireObject(anchor, field);
  requireKnownFields(anchor, field, anchorSchema.properties);
  return {
    title: requiredText(anchor.title, `${field}.title`, { max: LIMITS.anchorTitle }),
    description: requiredText(anchor.description, `${field}.description`, { max: LIMITS.anchorDescription }),
  };
}

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);
  const subject = validateAnchor(v.subject, "subject");
  const outcome = validateAnchor(v.outcome, "outcome");
  requireList(v.steps, "steps", { min: LIMITS.steps[0], max: LIMITS.steps[1], noun: "ribbon steps" });
  const steps = v.steps.map((step, index) => {
    const field = `steps[${index}]`;
    requireObject(step, field);
    requireKnownFields(step, field, stepSchema.properties);
    return {
      title: requiredText(step.title, `${field}.title`, { max: LIMITS.stepTitle }),
      description: requiredText(step.description, `${field}.description`, { max: LIMITS.stepDescription }),
      icon: requiredIcon(step.icon, `${field}.icon`),
    };
  });
  requireDistinctText(steps.map((s) => s.title), "steps.title");
  return {
    ...presentationText(v),
    subject,
    outcome,
    steps,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutVerticalOrigamiRibbon(parameters, measureText, renderOptions);
  return {
    body: React.createElement(VerticalOrigamiRibbonBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
