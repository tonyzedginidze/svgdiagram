import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { OptionCardsBody, layoutOptionCards } from "./option-cards-row-icon-points.jsx";

export const id = "option-cards-row-icon-points";

const LIMITS = Object.freeze({ name: 28, description: 64, point: 64, bestFor: 32, minPoints: 2, maxPoints: 4 });

export const systemInstruction = `Show two to four options to choose between as cards in one row, such as approaches, tools, plans, vendors, or strategies.
For each option give a name of 1 to 28 characters, one icon id of at most 64 characters, a one-line description of 1 to 64 characters saying what the option is, and two to four points of 3 to 64 characters each. Every point is drawn with a check mark, so write strengths only; tell a drawback as another option's strength. Make the points specific and informative using the request's facts and your own knowledge, but never invent numbers, amounts, percentages, prices, or dates. Give bestFor to every option or to none, a phrase of 1 to 32 characters naming who or what it suits. Keep the request's order. ${presentationInstruction("that names the choice")}
Icons: use a fitting Tabler icon such as tabler:rocket, tabler:building, tabler:users, tabler:bolt, or tabler:shield-check. For a named product, company, or technology use its thesvg-color logo, choosing the -light variant when available, such as thesvg-color:postgresql, thesvg-color:mongodb-light, or thesvg-color:github-light.`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    options: {
      type: "array",
      minItems: 2,
      maxItems: 4,
      items: {
        type: "object",
        properties: {
          name: { type: "string", minLength: 1, maxLength: LIMITS.name },
          icon: { type: "string", maxLength: 64 },
          description: { type: "string", minLength: 1, maxLength: LIMITS.description },
          points: { type: "array", minItems: LIMITS.minPoints, maxItems: LIMITS.maxPoints, items: { type: "string", minLength: 3, maxLength: LIMITS.point } },
          bestFor: { type: "string", minLength: 1, maxLength: LIMITS.bestFor },
        },
        required: ["name", "icon", "description", "points"],
      },
    },
  },
  required: ["options"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validOption(option, index) {
  const field = `options[${index}]`;
  requireObject(option, field);
  requireList(option.points, `${field}.points`, { min: LIMITS.minPoints, max: LIMITS.maxPoints, noun: "points" });
  const bestFor = optionalText(option.bestFor, `${field}.bestFor`, { max: LIMITS.bestFor });
  return {
    name: requiredText(option.name, `${field}.name`, { max: LIMITS.name }),
    icon: requiredIcon(option.icon, `${field}.icon`),
    description: requiredText(option.description, `${field}.description`, { max: LIMITS.description }),
    points: option.points.map((point, pointIndex) => requiredText(point, `${field}.points[${pointIndex}]`, { min: 3, max: LIMITS.point })),
    ...(bestFor !== undefined && { bestFor }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.options, "options", { min: 2, max: 4, noun: "options" });
  const cards = value.options.map(validOption);
  requireAllOrNone(cards, "bestFor", "Give bestFor for every option or for none");
  return { ...presentationText(value), options: cards };
}

export function render({ title, subtext, options: cards }, { measureText, options }) {
  const layout = layoutOptionCards(cards, measureText, options);
  return {
    body: React.createElement(OptionCardsBody, { cards, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
