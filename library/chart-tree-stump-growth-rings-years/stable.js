import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, optionalUnit, presentationInstruction, presentationText, requireKnownFields, requireList,
  requiredNumber, requiredText, sharesOf, sumAmounts,
} from "svgdiagram-ai/kit";
import { GrowthRingsBody, MIN_RING_SHARE, layoutGrowthRings } from "./chart-tree-stump-growth-rings-years.jsx";

export const id = "chart-tree-stump-growth-rings-years";

const LIMITS = Object.freeze({ rings: { min: 4, max: 12 }, marked: 4, description: 44, valueLabel: 28, prefix: 3, suffix: 12 });

export const systemInstruction = `Show how a whole was built up year by year as the growth rings on the cut face of a sawn tree stump: one ring per consecutive year from the center outward, each ring exactly as wide as that year's share of the total growth, so lean years show as thin rings. Use it for customers, revenue, hires, funds raised or units added each year.
Give ${LIMITS.rings.min} to ${LIMITS.rings.max} rings from the oldest year at the center to the newest at the bark, each with its four-digit year, consecutive with no gaps, and its positive value. Every value is at least ${MIN_RING_SHARE * 100}% of the total so its ring stays visible. Mark up to ${LIMITS.marked} years that matter with a description of 1 to ${LIMITS.description} characters saying specifically what happened that year, using the request's facts; leave the description out on every other ring. Give valueLabel, up to ${LIMITS.valueLabel} characters, naming what each year's value counts, such as New customers or Revenue added. Give an optional prefix up to ${LIMITS.prefix} characters and suffix up to ${LIMITS.suffix} characters for the unit. Years and values come only from the request: never invent, rescale or round them, and never add a year to fill a gap.
${presentationInstruction("that names what grew and over which years")}`;

const ringProperties = {
  year: { type: "string", minLength: 4, maxLength: 4, pattern: "^(?!0000)[0-9]{4}$" },
  value: { type: "number", exclusiveMinimum: 0, description: "This year's positive growth in the shared unit, as supplied; its ring is this share of the radius." },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    rings: {
      type: "array", minItems: LIMITS.rings.min, maxItems: LIMITS.rings.max,
      items: { type: "object", additionalProperties: false, properties: ringProperties, required: ["year", "value"] },
    },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    prefix: { type: "string", maxLength: LIMITS.prefix },
    suffix: { type: "string", maxLength: LIMITS.suffix },
  },
  required: ["rings", "valueLabel"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  typography: DESIGN_STYLE_OPTIONS.typography,
};

function validRing(ring, index) {
  const path = `rings[${index}]`;
  requireKnownFields(ring, path, ringProperties);
  const year = requiredText(ring.year, `${path}.year`, { max: 4 });
  if (!/^(?!0000)[0-9]{4}$/.test(year)) throw new TypeError(`${path}.year must be a four-digit year, got ${JSON.stringify(year)}`);
  const description = optionalText(ring.description, `${path}.description`, { max: LIMITS.description });
  return {
    year,
    value: requiredNumber(ring.value, `${path}.value`, { min: Number.MIN_VALUE }),
    ...(description !== undefined && { description }),
  };
}

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const rings = requireList(input.rings, "rings", { ...LIMITS.rings, noun: "rings" }).map(validRing);
  rings.slice(1).forEach((ring, index) => {
    if (Number(ring.year) !== Number(rings[index].year) + 1) {
      throw new TypeError(`rings[${index + 1}].year ${ring.year} must follow ${rings[index].year} by one year: one ring grows per year, with no gaps`);
    }
  });
  const marked = rings.filter((ring) => ring.description !== undefined).length;
  if (marked > LIMITS.marked) throw new TypeError(`${marked} rings carry a description; mark at most ${LIMITS.marked}`);
  const values = rings.map(({ value }) => value);
  requiredNumber(sumAmounts(values), "rings total");
  sharesOf(values).forEach((share, index) => {
    if (share < MIN_RING_SHARE) {
      throw new TypeError(`rings[${index}] ${rings[index].year} is ${(share * 100).toFixed(1)}% of the total; every ring must be at least ${MIN_RING_SHARE * 100}% so it stays visible`);
    }
  });
  const prefix = optionalUnit(input.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(input.suffix, "suffix", { max: LIMITS.suffix });
  const valueLabel = requiredText(input.valueLabel, "valueLabel", { max: LIMITS.valueLabel });
  return { ...presentationText(input), rings, valueLabel, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }) };
}

export function render(parameters, { measureText, options: chosen, theme, label: localize = englishLabels }) {
  const layout = layoutGrowthRings(parameters, measureText, chosen, localize);
  return {
    body: React.createElement(GrowthRingsBody, { layout, accent: chosen?.accent ?? theme.colors.accent }),
    width: layout.width, height: layout.height, text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
