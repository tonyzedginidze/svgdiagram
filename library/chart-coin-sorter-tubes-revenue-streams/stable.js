import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, decimalIntegerGrid, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { CoinSorterBody, layoutCoinSorter } from "./chart-coin-sorter-tubes-revenue-streams.jsx";

export const id = "chart-coin-sorter-tubes-revenue-streams";

// coins bounds every stack, tallest the largest stack's least height so the counter strip has a labelled mark, and
// remainder the least visible fraction of a cut coin.
const LIMITS = Object.freeze({ parts: { min: 3, max: 6 }, label: 24, prefix: 3, suffix: 8, unitValue: 1e9, coins: 24, tallest: 5, remainder: 0.1 });

export const systemInstruction = `Show how one amount of money divides into a few named parts as a coin sorter: one clear tube per part, each holding a stack of coins, one coin per stated unit of the part's amount, with any remainder drawn as a top coin cut to that fraction of its disc, so stack height is the amount on one shared scale, read against a counter strip; each part's share of the total is derived. Use for revenue by stream, spending by department, funding by source, savings by account, or donations by campaign.
Give the supplied currency prefix (up to ${LIMITS.prefix} characters, such as $ or €) and the common magnitude suffix (up to ${LIMITS.suffix} characters, such as M or k) when applicable, and unitValue, the amount one coin stands for in that magnitude, chosen so the largest part is ${LIMITS.tallest} to ${LIMITS.coins} coins, no part needs more than ${LIMITS.coins} coins counting a cut one, and every remainder is zero or at least a tenth of unitValue: amounts 18.5, 9 and 6.25 with unitValue 1 draw 18 coins and a half coin, 9 coins, and 6 coins and a quarter coin.
Give ${LIMITS.parts.min} to ${LIMITS.parts.max} parts in the request's order, each with a label of 1 to ${LIMITS.label} characters and value, the supplied amount in the stated magnitude. Use only supplied amounts; never invent, estimate or round them.
${presentationInstruction("that names the total being divided")}`;

const partProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0, description: "Amount in the stated magnitude; one coin is drawn per unitValue, and a remainder as a cut coin." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", maxLength: LIMITS.prefix },
    suffix: { type: "string", maxLength: LIMITS.suffix },
    unitValue: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.unitValue, description: "Amount one coin stands for, in the same magnitude as the values." },
    parts: {
      type: "array", minItems: LIMITS.parts.min, maxItems: LIMITS.parts.max,
      items: { type: "object", additionalProperties: false, properties: partProperties, required: ["label", "value"] },
    },
  },
  required: ["unitValue", "parts"],
};

export const options = {
  accent: { type: "color", label: "Sorter accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

// Each amount on one exact decimal grid with the unit: its whole coins and the cut coin's fraction of a disc.
function coinStacks(unitValue, parts) {
  const [unit, ...amounts] = decimalIntegerGrid([unitValue, ...parts.map((part) => part.value)]).values;
  const stacks = amounts.map((amount, index) => {
    const path = `parts[${index}].value`;
    const whole = amount / unit, remainder = amount % unit;
    const fraction = Number(remainder) / Number(unit);
    if (remainder !== 0n && fraction < LIMITS.remainder) throw new TypeError(`${path} leaves a remainder under a tenth of unitValue; choose a unitValue that divides it more evenly`);
    const coins = Number(whole) + (remainder === 0n ? 0 : 1);
    if (coins > LIMITS.coins) throw new TypeError(`${path} needs more than ${LIMITS.coins} coins of unitValue`);
    return { whole: Number(whole), fraction, coins };
  });
  if (Math.max(...stacks.map((stack) => stack.coins)) < LIMITS.tallest) throw new TypeError(`unitValue must make the largest part at least ${LIMITS.tallest} coins`);
  return stacks;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const unitValue = requiredNumber(value.unitValue, "unitValue", { min: 0, max: LIMITS.unitValue });
  if (unitValue <= 0) throw new TypeError("unitValue must be above 0");
  const parts = requireList(value.parts, "parts", { ...LIMITS.parts, noun: "parts" }).map((part, index) => {
    const path = `parts[${index}]`;
    requireObject(part, path);
    requireKnownFields(part, path, partProperties);
    const amount = requiredNumber(part.value, `${path}.value`, { min: 0 });
    if (amount <= 0) throw new TypeError(`${path}.value must be above 0`);
    return { label: requiredText(part.label, `${path}.label`, { max: LIMITS.label }), value: amount };
  });
  requireDistinctText(parts.map((part) => part.label), "part labels");
  coinStacks(unitValue, parts);
  return { ...presentationText(value), ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), unitValue, parts };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const stacks = coinStacks(parameters.unitValue, parameters.parts);
  const parts = parameters.parts.map((part, index) => ({ ...part, ...stacks[index] }));
  const layout = layoutCoinSorter({ ...parameters, parts }, measureText, options, localize);
  return { body: React.createElement(CoinSorterBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
