import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields,
  requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { EggBasketsBody, layoutEggBaskets } from "./chart-eggs-baskets-unit-shares.jsx";

export const id = "chart-eggs-baskets-unit-shares";

const LIMITS = Object.freeze({ baskets: { min: 2, max: 5 }, count: { min: 0, max: 60 }, label: 24, unit: 28 });
const basketFields = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  count: { type: "integer", minimum: LIMITS.count.min, maximum: LIMITS.count.max, description: "Whole units this basket holds; one egg is drawn per unit." },
};

export const systemInstruction = `Show how a whole is spread across a few holders as eggs in baskets: one egg per unit, so the fullest basket shows the dependence at a glance. Use it for revenue by customer, spend by supplier, a portfolio by asset, or traffic by channel. Give the unit, up to ${LIMITS.unit} characters, saying what one egg stands for, such as 1% of revenue or 1 store. Give ${LIMITS.baskets.min} to ${LIMITS.baskets.max} baskets in the request's order, each with a label up to ${LIMITS.label} characters and a whole count from ${LIMITS.count.min} to ${LIMITS.count.max} units. Counts come only from the request: never invent, rescale or round them to reach a total, and keep a holder with nothing as a count of 0. At least one basket holds an egg. Basket labels differ from each other. ${presentationInstruction("that names the whole and its holders")}`;

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "What one egg stands for, such as 1% of revenue." },
    baskets: {
      type: "array", minItems: LIMITS.baskets.min, maxItems: LIMITS.baskets.max,
      items: { type: "object", additionalProperties: false, properties: basketFields, required: Object.keys(basketFields) },
    },
  },
  required: ["unit", "baskets"],
};

export const options = { accent: { type: "color", label: "Accent", optional: true }, typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const unit = requiredText(input.unit, "unit", { max: LIMITS.unit });
  const baskets = requireList(input.baskets, "baskets", { ...LIMITS.baskets, noun: "baskets" }).map((basket, index) => {
    const field = `baskets[${index}]`;
    requireKnownFields(basket, field, basketFields);
    return {
      label: requiredText(basket.label, `${field}.label`, { max: LIMITS.label }),
      count: requiredNumber(basket.count, `${field}.count`, { ...LIMITS.count, integer: true }),
    };
  });
  requireDistinctText(baskets.map(({ label }) => label), "basket labels");
  if (baskets.every(({ count }) => count === 0)) throw new TypeError("baskets must hold at least one egg between them");
  return { ...presentationText(input), unit, baskets };
}

export function render(parameters, { measureText, options: chosen, label: localize = englishLabels }) {
  const layout = layoutEggBaskets(parameters, measureText, chosen, localize);
  return { body: React.createElement(EggBasketsBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
