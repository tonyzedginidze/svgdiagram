import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireChoice, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { ChainBody, NOTE_TONE_IDS, layoutChain } from "./flowchart-vertical-chain-side-notes.jsx";

export const id = "flowchart-vertical-chain-side-notes";

const LIMITS = Object.freeze({ steps: [3, 8], title: 40, description: 90, note: 90 });

export const systemInstruction = `Show a linear flow: steps one after another from top to bottom, where some steps carry a side note, such as a setup guide with tips, an onboarding flow with warnings, a data migration with caveats, or a release checklist with reminders. Give ${LIMITS.steps[0]} to ${LIMITS.steps[1]} steps in order. For each give a short title of a few words, an optional one-sentence description, and one icon id. Add a note to the steps where a side remark helps, at least one and never every step unless each needs it: one short sentence with a tone, info for context, tip for advice, or warning for a risk or a common mistake. Make every step and note specific and informative: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the flow")} Never invent numbers, amounts, dates, or durations.
Icons: use a Tabler icon that fits the step (such as tabler:download, tabler:settings, tabler:key, tabler:database, tabler:rocket). When a step is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:github-light, thesvg-color:docker, thesvg-color:postgresql).`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: LIMITS.steps[0],
      maxItems: LIMITS.steps[1],
      items: {
        type: "object",
        properties: {
          title: { type: "string", minLength: 1, maxLength: LIMITS.title },
          description: { type: "string", minLength: 1, maxLength: LIMITS.description },
          icon: { type: "string", minLength: 1, maxLength: 64 },
          note: {
            type: "object",
            properties: { text: { type: "string", minLength: 1, maxLength: LIMITS.note }, tone: { type: "string", enum: NOTE_TONE_IDS } },
            required: ["text", "tone"],
          },
        },
        required: ["title", "icon"],
      },
    },
  },
  required: ["steps"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validNote(note, field) {
  if (note === undefined) return undefined;
  requireObject(note, field);
  requireChoice(note.tone, `${field}.tone`, NOTE_TONE_IDS);
  return { text: requiredText(note.text, `${field}.text`, { max: LIMITS.note }), tone: note.tone };
}

function validStep(step, index) {
  const field = `steps[${index}]`;
  requireObject(step, field);
  const description = optionalText(step.description, `${field}.description`, { max: LIMITS.description });
  const note = validNote(step.note, `${field}.note`);
  return {
    title: requiredText(step.title, `${field}.title`, { max: LIMITS.title }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(step.icon, `${field}.icon`),
    ...(note && { note }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.steps, "steps", { min: LIMITS.steps[0], max: LIMITS.steps[1], noun: "steps" });
  const steps = value.steps.map(validStep);
  if (!steps.some((step) => step.note)) throw new TypeError("At least one step needs a note; this design is for steps with side notes");
  return { ...presentationText(value), steps };
}

export function render({ title, subtext, steps }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutChain(steps, measureText, options, localize);
  return {
    body: React.createElement(ChainBody, { steps, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
