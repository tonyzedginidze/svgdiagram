import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  labelComparisonKey,
  optionalText,
  presentationInstruction,
  presentationText,
  requireChoice,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
  optionalUnit,
} from "svgdiagram-ai/kit";
import { DELTA_DIRECTIONS, DELTA_TONES, KpiCardsBody, layoutKpiCards } from "./stats-card-row-delta-pills.jsx";

export const id = "stats-card-row-delta-pills";
const LIMITS = Object.freeze({ label: 28, value: 24, deltaUnit: 12, description: 48 });
export const systemInstruction = `Show two to five supplied headline metrics in a row of icon cards, each with its current displayed value and independently optional change and context. Suits dashboard metrics such as revenue, active users, churn and response time. Preserve supplied order, distinct labels of 1 to 28 characters, numeric current value strings of 1 to 24 characters containing a digit and one supported icon per card. Preserve values exactly as supplied, including signs, currency and units; never invent or round measurements.
A supplied delta is a finite nonnegative numeric magnitude, paired with direction up, down or unchanged. A zero delta requires unchanged; a positive delta requires up or down. Include deltaUnit of 1 to 12 characters only when supplied, and an optional explicitly supplied tone positive, negative or neutral. Never infer favorability from direction or the metric name; an unclassified change remains neutral. Changes may be absent from individual metrics; never fabricate coverage or a comparison interval. Optional description of 1 to 48 characters retains supplied context independently of changes. Omit unspecified optional fields. ${presentationInstruction("that names the metric set")}
Icons use a fitting Tabler id, such as tabler:users, tabler:clock or tabler:currency-dollar. For a named product, company or technology use its thesvg-color logo and its -light variant when available, such as thesvg-color:stripe.`;
export const responseSchema = {
  type: "object", properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    cards: { type: "array", minItems: 2, maxItems: 5, items: { type: "object", properties: {
      label: { type: "string", minLength: 1, maxLength: LIMITS.label },
      value: { type: "string", minLength: 1, maxLength: LIMITS.value, pattern: "[0-9]" },
      icon: { type: "string", minLength: 1 },
      delta: { type: "number", minimum: 0 },
      direction: { type: "string", enum: DELTA_DIRECTIONS },
      deltaUnit: { type: "string", minLength: 1, maxLength: LIMITS.deltaUnit },
      tone: { type: "string", enum: DELTA_TONES },
      description: { type: "string", minLength: 1, maxLength: LIMITS.description },
    }, required: ["label", "value", "icon"] } },
  }, required: ["cards"],
};
export const options = { ...DESIGN_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };
export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.cards, "cards", { min: 2, max: 5, noun: "supplied metrics" });
  const names = new Set();
  const cards = Array.from(value.cards, (card, index) => {
    const field = `cards[${index}]`;
    requireObject(card, field);
    const label = requiredText(card.label, `${field}.label`, { max: LIMITS.label });
    const labelKey = labelComparisonKey(label);
    if (names.has(labelKey)) throw new TypeError(`${field}.label repeats a metric name`);
    names.add(labelKey);
    const result = { label, value: requiredText(card.value, `${field}.value`, { max: LIMITS.value }), icon: requiredIcon(card.icon, `${field}.icon`) };
    if (!/\d/.test(result.value)) throw new TypeError(`${field}.value must retain a supplied numeric display value`);
    if (card.delta !== undefined) {
      if (!Number.isFinite(card.delta) || card.delta < 0) throw new TypeError(`${field}.delta must be a finite nonnegative numeric magnitude`);
      const direction = requireChoice(card.direction, `${field}.direction`, DELTA_DIRECTIONS);
      if ((card.delta === 0) !== (direction === "unchanged")) throw new TypeError(`${field}.direction must be unchanged for zero and up/down for a positive delta`);
      result.delta = card.delta;
      result.direction = direction;
      const unit = optionalUnit(card.deltaUnit, `${field}.deltaUnit`, { max: LIMITS.deltaUnit });
      if (unit !== undefined) result.deltaUnit = unit;
      if (card.tone !== undefined) result.tone = requireChoice(card.tone, `${field}.tone`, DELTA_TONES);
    } else if ([card.direction, card.deltaUnit, card.tone].some(part => part !== undefined)) throw new TypeError(`${field}.direction, deltaUnit and tone require a supplied delta`);
    const description = optionalText(card.description, `${field}.description`, { max: LIMITS.description });
    if (description !== undefined) result.description = description;
    return result;
  });
  return { ...presentationText(value), cards };
}
export function render({ title, subtext, cards }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutKpiCards(cards, measureText, options, localize);
  return { body: React.createElement(KpiCardsBody, { cards, layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
