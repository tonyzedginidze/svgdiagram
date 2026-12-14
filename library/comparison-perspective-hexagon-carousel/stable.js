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
import { PerspectiveHexagonCarouselBody, layoutPerspectiveHexagonCarousel } from "./comparison-perspective-hexagon-carousel.jsx";

export const id = "comparison-perspective-hexagon-carousel";

const LIMITS = Object.freeze({
  cards: 2,
  heroTitle: 26,
  heroDescription: 112,
  cardTitle: 22,
  cardDescription: 88,
});

export const systemInstruction = `Show one focal hero concept flanked by two complementary peers in a 3D perspective hexagon carousel. It suits product capability spotlights, featured-option comparisons, and three-pillar strategic showcases where one centerpiece leads two supporting peers. hero holds the front-center emphasized hexagon with title (up to ${LIMITS.heroTitle} characters), description (up to ${LIMITS.heroDescription} characters), and icon (a Tabler icon such as tabler:users-group, tabler:sparkles, or tabler:shield-check). cards holds exactly ${LIMITS.cards} flanking hexagons (left and right), each with title (up to ${LIMITS.cardTitle} characters), description (up to ${LIMITS.cardDescription} characters), and icon (a Tabler icon such as tabler:bulb or tabler:puzzle). Never invent metrics, percentages, or dates not in the request. ${presentationInstruction("that names the showcase")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const heroSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.heroTitle),
    description: textSchema(LIMITS.heroDescription),
    icon: textSchema(48),
  },
  required: ["title", "description", "icon"],
  additionalProperties: false,
};

const cardSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.cardTitle),
    description: textSchema(LIMITS.cardDescription),
    icon: textSchema(48),
  },
  required: ["title", "description", "icon"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hero: heroSchema,
    cards: {
      type: "array",
      items: cardSchema,
      minItems: LIMITS.cards,
      maxItems: LIMITS.cards,
    },
  },
  required: ["hero", "cards"],
  additionalProperties: false,
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);
  requireObject(v.hero, "hero");
  requireKnownFields(v.hero, "hero", heroSchema.properties);
  const hero = {
    title: requiredText(v.hero.title, "hero.title", { max: LIMITS.heroTitle }),
    description: requiredText(v.hero.description, "hero.description", { max: LIMITS.heroDescription }),
    icon: requiredIcon(v.hero.icon, "hero.icon"),
  };
  requireList(v.cards, "cards", { min: LIMITS.cards, max: LIMITS.cards, noun: "flanking cards" });
  const cards = v.cards.map((card, index) => {
    const field = `cards[${index}]`;
    requireObject(card, field);
    requireKnownFields(card, field, cardSchema.properties);
    return {
      title: requiredText(card.title, `${field}.title`, { max: LIMITS.cardTitle }),
      description: requiredText(card.description, `${field}.description`, { max: LIMITS.cardDescription }),
      icon: requiredIcon(card.icon, `${field}.icon`),
    };
  });
  requireDistinctText([hero.title, ...cards.map((c) => c.title)], "titles");
  return {
    ...presentationText(v),
    hero,
    cards,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutPerspectiveHexagonCarousel(parameters, measureText, renderOptions);
  return {
    body: React.createElement(PerspectiveHexagonCarouselBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
