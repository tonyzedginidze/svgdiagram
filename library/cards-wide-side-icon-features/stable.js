import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireList, requireObject, requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { SideIconCardsBody, layoutSideIconCards } from "./cards-wide-side-icon-features.jsx";

export const id = "cards-wide-side-icon-features";

export const systemInstruction = `Show two to eight wide feature cards, each with an icon, a short title, and a description of one or two sentences: the features, benefits, services, use cases, or principles of one product, team, or idea, when each needs a little more explanation than a caption.
For each card give a title of at most 40 characters, a specific and informative description of 8 to 140 characters that says what it is and why it matters, and one icon id of at most 64 characters. Use the facts the request gives and your own knowledge to fill in what it leaves out, but never invent numbers, amounts, percentages, dates, prices, or people. Keep the order the request gives. ${presentationInstruction("that names the set")}
Icons: use a Tabler icon that fits the card (such as tabler:bolt, tabler:shield-check, tabler:chart-bar, tabler:users, tabler:cloud, tabler:headset). When a card is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:slack, thesvg-color:github-light, thesvg-color:postgresql).`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    cards: {
      type: "array",
      minItems: 2,
      maxItems: 8,
      items: {
        type: "object",
        properties: {
          title: { type: "string", minLength: 1, maxLength: 40 },
          description: { type: "string", minLength: 8, maxLength: 140 },
          icon: { type: "string", maxLength: 64 },
        },
        required: ["title", "description", "icon"],
      },
    },
  },
  required: ["cards"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validCard(card, index) {
  const field = `cards[${index}]`;
  requireObject(card, field);
  return {
    title: requiredText(card.title, `${field}.title`, { max: 40 }),
    description: requiredText(card.description, `${field}.description`, { min: 8, max: 140 }),
    icon: requiredIcon(card.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.cards, "cards", { min: 2, max: 8, noun: "cards" });
  return { ...presentationText(value), cards: value.cards.map(validCard) };
}

export function render({ title, subtext, cards }, { measureText, options }) {
  const layout = layoutSideIconCards(cards, measureText, options);
  return {
    body: React.createElement(SideIconCardsBody, { cards, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
