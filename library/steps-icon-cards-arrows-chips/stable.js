import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireList, requireObject,
  requireChoice, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { ArrowCardsBody, layoutArrowCards } from "./steps-icon-cards-arrows-chips.jsx";

export const id = "steps-icon-cards-arrows-chips";

export const systemInstruction = `Show a short process as a row of cards joined by arrows, one card per step with an icon, a title, a description, and an optional chip: an approval flow, an order fulfillment process, a request workflow, or a hand-off between teams.
Give three to five steps in order. For each give a short title, an optional one-sentence description, and one icon id. When chips are supplied, set chipKind to duration or owner and give each step a chip with its duration (such as 2 days or Under 1 hour) or its owner (such as Finance team) only when the request gives them; never invent durations or owners, omit chipKind when there are no chips, and give a chip for every step or for none, all of the same kind. Make every description specific and informative: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the process")}
Icons: use a Tabler icon that fits the step (such as tabler:file-text, tabler:user-check, tabler:package, tabler:truck, tabler:circle-check). When a step is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:stripe, thesvg-color:github-light, thesvg-color:slack).`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    chipKind: { type: "string", enum: ["duration", "owner"] },
    steps: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: {
        type: "object",
        properties: {
          title: { type: "string", maxLength: 32 },
          description: { type: "string", maxLength: 90 },
          icon: { type: "string", maxLength: 64 },
          chip: { type: "string", maxLength: 20 },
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

function validStep(step, index) {
  const field = `steps[${index}]`;
  requireObject(step, field);
  const description = optionalText(step.description, `${field}.description`, { max: 90 });
  const chip = optionalText(step.chip, `${field}.chip`, { max: 20 });
  return {
    title: requiredText(step.title, `${field}.title`, { max: 32 }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(step.icon, `${field}.icon`),
    ...(chip !== undefined && { chip }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.steps, "steps", { min: 3, max: 5, noun: "steps" });
  const steps = value.steps.map(validStep);
  requireAllOrNone(steps, "chip", "Give a chip for every step or for none");
  const hasChips = steps.some((step) => step.chip !== undefined);
  if (hasChips) requireChoice(value.chipKind, "chipKind", ["duration", "owner"]);
  else if (value.chipKind !== undefined) throw new TypeError("chipKind requires a chip on every step");
  return { ...presentationText(value), ...(hasChips && { chipKind: value.chipKind }), steps };
}

export function render({ title, subtext, chipKind, steps }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutArrowCards({ steps, chipKind }, measureText, options, localize);
  return {
    body: React.createElement(ArrowCardsBody, { steps, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
