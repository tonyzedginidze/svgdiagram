import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, labelComparisonKey, optionalText, presentationInstruction, presentationText, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { StepsBody, layoutSteps } from "./steps-center-spine-two-tracks.jsx";

export const id = "steps-center-spine-two-tracks";

export const systemInstruction = `Show an ordered process as numbered steps down a center spine, with two named tracks: at every step, one callout describes the left track's action and one describes the right track's corresponding action. Tracks represent two participants or layers, such as Customer and Team, Client and Server, or Frontend and Backend. The row means the actions belong to the same process step; do not imply they occur simultaneously. Keep each track on the same side throughout.
Give exactly two distinct track names, each up to 24 characters, with the left track first. Give two to six steps in process order. Each step requires left and right callouts, each with a title up to 40 characters, optional description up to 90 characters, and supported icon id. Use supplied facts and general knowledge to explain actions, but never invent amounts, durations, dates, percentages, or other quantities. ${presentationInstruction("that names the process")}
Icons: use a supported Tabler icon that fits the action. For a named product, company, or technology use its supported thesvg-color logo, taking the -light variant when both -light and -dark exist.`;

const LIMITS = Object.freeze({ tracks: 24, steps: { min: 2, max: 6 }, title: 40, description: 90 });
const callout = {
  type: "object",
  properties: {
    title: { type: "string", maxLength: LIMITS.title },
    description: { type: "string", maxLength: LIMITS.description },
    icon: { type: "string", maxLength: 64 },
  },
  required: ["title", "icon"],
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    tracks: { type: "array", minItems: 2, maxItems: 2, items: { type: "string", maxLength: LIMITS.tracks } },
    steps: {
      type: "array", minItems: LIMITS.steps.min, maxItems: LIMITS.steps.max,
      items: { type: "object", properties: { left: callout, right: callout }, required: ["left", "right"] },
    },
  },
  required: ["tracks", "steps"],
};

export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => name !== "cardFill")),
  ...LINE_STYLE_OPTIONS,
  alignment: { ...DESIGN_STYLE_OPTIONS.alignment, default: "start" },
  accent: { type: "color", label: "Accent", optional: true },
};

function validCallout(value, field) {
  requireObject(value, field);
  const description = optionalText(value.description, `${field}.description`, { max: LIMITS.description });
  return {
    title: requiredText(value.title, `${field}.title`, { max: LIMITS.title }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(value.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.tracks, "tracks", { min: 2, max: 2, noun: "track names" });
  const tracks = value.tracks.map((track, index) => requiredText(track, `tracks[${index}]`, { max: LIMITS.tracks }));
  if (new Set(tracks.map(labelComparisonKey)).size !== 2) throw new TypeError("tracks must have two distinct names");
  requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" });
  const steps = value.steps.map((step, index) => {
    const field = `steps[${index}]`;
    requireObject(step, field);
    return { left: validCallout(step.left, `${field}.left`), right: validCallout(step.right, `${field}.right`) };
  });
  return { ...presentationText(value), tracks, steps };
}

export function render({ title, subtext, tracks, steps }, { measureText, options }) {
  const layout = layoutSteps({ tracks, steps }, measureText, options);
  return { body: React.createElement(StepsBody, { steps, layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
