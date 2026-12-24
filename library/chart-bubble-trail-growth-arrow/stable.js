import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES, optionalText, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { BubbleTrailBody, layoutBubbleTrail, minimumTrailRadius, trailRadii } from "./chart-bubble-trail-growth-arrow.jsx";

export const id = "chart-bubble-trail-growth-arrow";

const LIMITS = Object.freeze({ periods: [8, 30], milestones: [2, 4], period: 10, valueLabel: 32, label: 28, description: 56, prefix: 3, suffix: 12, maxValue: 1e15 });

export const systemInstruction = `Show one measure growing over ${LIMITS.periods[0]}–${LIMITS.periods[1]} successive periods as a trail of discs that curves upward into an arrowhead: one disc per period, in order, each disc's area proportional to its value and every disc packed against the next, so the trail swells as the measure grows. Supplied milestones are marked by numbered rings on their periods' discs with short callouts. It suits monthly active users with launches, recurring revenue with funding rounds, subscribers with campaigns, installed base with releases, or members with programme stages. categories are ${LIMITS.periods[0]}–${LIMITS.periods[1]} distinct period labels of up to ${LIMITS.period} characters in time order, as the request writes them (Jan 25, Q3, 2024). values holds exactly one number above zero per category, in one unit and magnitude, from the request; the last value must be greater than the first, since the trail draws growth. Each value must be large enough relative to the largest to draw a visible disc. Never invent, round or interpolate a value. valueLabel (up to ${LIMITS.valueLabel} characters) names the measure, such as Monthly active users. milestones are ${LIMITS.milestones[0]}–${LIMITS.milestones[1]} supplied events in time order, each at a different period: position is that exact category, label (up to ${LIMITS.label} characters) names the event, and description (optional, up to ${LIMITS.description}) adds one short supplied fact about it. A milestone is noted at its period only: never write that it caused a change unless the request says so, and never invent events or figures. Optional prefix (up to ${LIMITS.prefix} characters, the currency marker) and suffix (up to ${LIMITS.suffix} characters, the unit or magnitude) preserve supplied units; omit unknown units. ${presentationInstruction("that names the measure and its time span")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const milestoneSchema = {
  type: "object",
  properties: { position: textSchema(LIMITS.period), label: textSchema(LIMITS.label), description: textSchema(LIMITS.description) },
  required: ["position", "label"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    categories: { type: "array", items: textSchema(LIMITS.period), minItems: LIMITS.periods[0], maxItems: LIMITS.periods[1] },
    values: {
      type: "array",
      items: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.maxValue, description: "The supplied value for one period in the common unit, before display formatting, such as 4.6 for 4.6k users." },
      minItems: LIMITS.periods[0],
      maxItems: LIMITS.periods[1],
    },
    valueLabel: textSchema(LIMITS.valueLabel),
    milestones: { type: "array", items: milestoneSchema, minItems: LIMITS.milestones[0], maxItems: LIMITS.milestones[1] },
    prefix: textSchema(LIMITS.prefix),
    suffix: textSchema(LIMITS.suffix),
  },
  required: ["categories", "values", "valueLabel", "milestones"],
  additionalProperties: false,
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

function validMilestones(milestones, categories) {
  requireList(milestones, "milestones", { min: LIMITS.milestones[0], max: LIMITS.milestones[1], noun: "milestones" });
  let previous = -1;
  return milestones.map((milestone, index) => {
    const field = `milestones[${index}]`;
    requireObject(milestone, field);
    requireKnownFields(milestone, field, milestoneSchema.properties);
    const position = requiredExactText(milestone.position, `${field}.position`, { max: LIMITS.period });
    const at = categories.indexOf(position);
    if (at < 0) throw new TypeError(`${field}.position must be one of the categories exactly; got ${JSON.stringify(position)}`);
    if (at <= previous) throw new TypeError(`${field}.position must come after the previous milestone's period; give milestones in time order, one per period`);
    previous = at;
    const description = optionalText(milestone.description, `${field}.description`, { max: LIMITS.description });
    return { position, label: requiredText(milestone.label, `${field}.label`, { max: LIMITS.label }), ...(description !== undefined && { description }) };
  });
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.categories, "categories", { min: LIMITS.periods[0], max: LIMITS.periods[1], noun: "periods" });
  const categories = value.categories.map((label, index) => requiredExactText(label, `categories[${index}]`, { max: LIMITS.period }));
  requireDistinctText(categories, "categories");
  requireList(value.values, "values", { min: categories.length, max: categories.length, noun: "values, one per category" });
  const values = value.values.map((amount, index) => {
    const number = requiredNumber(amount, `values[${index}]`, { max: LIMITS.maxValue });
    if (number <= 0) throw new TypeError(`values[${index}] must be above zero: a disc's area shows the value`);
    return number;
  });
  if (values[values.length - 1] <= values[0]) throw new TypeError("The last value must be greater than the first: the trail draws growth, so use a line chart for a measure that ends lower");
  const tooSmall = trailRadii(values).findIndex((radius) => radius < minimumTrailRadius);
  if (tooSmall >= 0) throw new TypeError(`values[${tooSmall}] is too small relative to the largest value to draw a visible disc`);
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    categories,
    values,
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    milestones: validMilestones(value.milestones, categories),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBubbleTrail(parameters, measureText, localize);
  return {
    body: React.createElement(BubbleTrailBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
