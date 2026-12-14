import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireChoice,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { IcebergBody, layoutIceberg } from "./layers-iceberg-surface-subsurface.jsx";

export const id = "layers-iceberg-surface-subsurface";

const LAYERS = Object.freeze(["above", "below"]);
const LIMITS = Object.freeze({
  zoneLabel: 22,
  title: 26,
  description: 88,
  aboveCount: 2,
  belowCounts: Object.freeze([2, 4]),
});

const cardProperties = {
  layer: { type: "string", enum: LAYERS },
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction =
  "Show a visible-vs-hidden iceberg diagram contrasting two surface-level factors above the waterline against two or four " +
  "deeper underlying factors below the waterline, framing a sculpted faceted iceberg. " +
  `Give aboveLabel and belowLabel (1–${LIMITS.zoneLabel} characters each, distinct, naming the visible surface zone and the hidden underwater zone in the request's terms, such as Visible outcomes and Underlying drivers). ` +
  "Give cards as a flat list containing exactly 2 entries with layer \"above\" and either 2 or 4 entries with layer \"below\" (4 or 6 total). " +
  `Each card needs a distinct title (1–${LIMITS.title} characters), a specific description (1–${LIMITS.description} characters), and a supported icon. ` +
  "Never invent metrics, dates, or unsupported claims. " +
  "Icons: use a fitting Tabler icon such as tabler:eye, tabler:device-analytics, tabler:database, tabler:shield-lock, tabler:cpu or tabler:git-branch, " +
  "or a supported thesvg-color logo (-light variant when available) for a named product, company or technology. " +
  presentationInstruction("that names the iceberg contrast");

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    aboveLabel: { type: "string", minLength: 1, maxLength: LIMITS.zoneLabel },
    belowLabel: { type: "string", minLength: 1, maxLength: LIMITS.zoneLabel },
    cards: {
      type: "array",
      minItems: 4,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        properties: cardProperties,
        required: ["layer", "title", "description", "icon"],
      },
    },
  },
  required: ["aboveLabel", "belowLabel", "cards"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

function validCard(card, index) {
  const field = `cards[${index}]`;
  requireKnownFields(card, field, cardProperties);
  return {
    layer: requireChoice(card.layer, `${field}.layer`, LAYERS),
    title: requiredText(card.title, `${field}.title`, { max: LIMITS.title }),
    description: requiredText(card.description, `${field}.description`, { max: LIMITS.description }),
    icon: requiredIcon(card.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const aboveLabel = requiredText(value.aboveLabel, "aboveLabel", { max: LIMITS.zoneLabel });
  const belowLabel = requiredText(value.belowLabel, "belowLabel", { max: LIMITS.zoneLabel });
  requireDistinctText([aboveLabel, belowLabel], "Above and below zone labels");
  const cards = requireList(value.cards, "cards", { min: 4, max: 6, noun: "cards" }).map(validCard);
  const aboveCount = cards.filter((card) => card.layer === "above").length;
  const belowCount = cards.filter((card) => card.layer === "below").length;
  if (aboveCount !== LIMITS.aboveCount) {
    throw new TypeError(`cards must contain exactly ${LIMITS.aboveCount} "above" entries; got ${aboveCount}`);
  }
  if (!LIMITS.belowCounts.includes(belowCount)) {
    throw new TypeError(`cards must contain ${LIMITS.belowCounts.join(" or ")} "below" entries; got ${belowCount}`);
  }
  requireDistinctText(cards.map((card) => card.title), "Card titles");
  return { ...presentationText(value), aboveLabel, belowLabel, cards };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutIceberg(parameters, measureText);
  return {
    body: React.createElement(IcebergBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
