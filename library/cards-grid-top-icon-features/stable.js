import React from "react";
import {
  DESIGN_STYLE_OPTIONS, GRID_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { FeatureGridBody, layoutFeatureGrid } from "./cards-grid-top-icon-features.jsx";

export const id = "cards-grid-top-icon-features";

export const systemInstruction = `Show a grid of three to nine feature cards: the features, benefits, capabilities, or values of one product, service, team, or idea, each with an icon, a short title, and a one-sentence description.
For each card give a title of a few words, one specific and informative sentence that says what the feature does or why it matters, and one icon id. Use the facts the request gives and your own knowledge to fill in what it leaves out, but never invent numbers, prices, or people. Keep the order the request gives. ${presentationInstruction("that names the set")}
Icons: use a Tabler icon that fits the feature (such as tabler:bolt, tabler:shield-check, tabler:chart-line, tabler:users, tabler:plug-connected, tabler:lock). When a card is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:slack, thesvg-color:github-light, thesvg-color:stripe).`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    cards: {
      type: "array",
      minItems: 3,
      maxItems: 9,
      items: {
        type: "object",
        properties: {
          title: { type: "string", maxLength: 32 },
          description: { type: "string", minLength: 8, maxLength: 110 },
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
  ...GRID_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
  colors: { type: "choice", choices: ["accent", "palette"], label: "Colors", default: "accent" },
};

function validCard(card, index) {
  const field = `cards[${index}]`;
  requireObject(card, field);
  return {
    title: requiredText(card.title, `${field}.title`, { max: 32 }),
    description: requiredText(card.description, `${field}.description`, { min: 8, max: 110 }),
    icon: requiredIcon(card.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.cards, "cards", { min: 3, max: 9, noun: "cards" });
  return { ...presentationText(value), cards: value.cards.map(validCard) };
}

export function render({ title, subtext, cards }, { measureText, options }) {
  const layout = layoutFeatureGrid(cards, measureText, options);
  return {
    body: React.createElement(FeatureGridBody, { cards, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
