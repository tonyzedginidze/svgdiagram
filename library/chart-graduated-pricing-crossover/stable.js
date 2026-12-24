import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { GraduatedPricingCrossoverBody, layoutGraduatedPricingCrossover } from "./chart-graduated-pricing-crossover.jsx";

export const id = "chart-graduated-pricing-crossover";
export const systemInstruction = `Compare the total charges of three graduated tariffs and identify which alternatives are least expensive at each usage level. Use for software jobs, storage or contract manufacturing. Provide one common unit for usage and one priceUnit, each up to 15 characters. Give exactly three plans with distinct names up to 20 characters and supplied whole baseCharge from 0 to 1000000. Give 2 to 4 bands per plan. Each bands record has the exact plan name as its group, a strictly increasing whole end from 1 to 100000 within that group, and the whole unitPrice from 0 to 10000 for usage between its previous end (zero for the first band) and its end. All plans must have the same final end. Apply each rate to incremental usage only, modeled continuously up to the supplied end. Never invent tariffs or rate breaks. ${presentationInstruction("that names the three tariffs being compared")}`;
const BAND_COUNTS = Object.freeze({ min: 2, max: 4 });
const PLAN_COUNT = 3;
const PLAN_NAME_LENGTH = 20;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 15},
    priceUnit: {"type": "string", "minLength": 1, "maxLength": 15},
    plans: {
      type: "array", minItems: PLAN_COUNT, maxItems: PLAN_COUNT,
      items: {
        type: "object", additionalProperties: false,
        properties: {
          name: { type: "string", minLength: 1, maxLength: PLAN_NAME_LENGTH },
          baseCharge: { type: "integer", minimum: 0, maximum: 1000000 },
        },
        required: ["name", "baseCharge"],
      },
    },
    bands: {
      type: "array", minItems: PLAN_COUNT * BAND_COUNTS.min, maxItems: PLAN_COUNT * BAND_COUNTS.max,
      items: {
        type: "object", additionalProperties: false,
        properties: {
          group: { type: "string", minLength: 1, maxLength: PLAN_NAME_LENGTH },
          end: { type: "integer", minimum: 1, maximum: 100000 },
          unitPrice: { type: "integer", minimum: 0, maximum: 10000 },
        },
        required: ["group", "end", "unitPrice"],
      },
    },
  },
  required: ["unit", "priceUnit", "plans", "bands"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const priceUnit = requiredText(input.priceUnit, "priceUnit", { max: fields.priceUnit.maxLength });
  const schema = fields.plans.items.properties;
  const plans = requireList(input.plans, "plans", { min: fields.plans.minItems, max: fields.plans.maxItems, noun: "plans" }).map((entry, index) => {
    const field = "plans[" + index + "]";
    requireKnownFields(entry, field, schema);
    const name = requiredExactText(entry.name, field + ".name", { max: schema.name.maxLength });
    const baseCharge = requiredNumber(entry.baseCharge, field + ".baseCharge", { min: schema.baseCharge.minimum, max: schema.baseCharge.maximum, integer: true });
    return { name, baseCharge };
  });
  requireDistinctText(plans.map(({ name }) => name), "plan names");
  const bandSchema = fields.bands.items.properties;
  const ends = new Map(plans.map(({ name }) => [name, []]));
  const bands = requireList(input.bands, "bands", { min: fields.bands.minItems, max: fields.bands.maxItems, noun: "pricing bands" }).map((entry, index) => {
    const field = "bands[" + index + "]";
    requireKnownFields(entry, field, bandSchema);
    const group = requiredExactText(entry.group, field + ".group", { max: bandSchema.group.maxLength });
    if (!ends.has(group)) throw new TypeError(field + ".group must exactly match a supplied plan name");
    const breaks = ends.get(group);
    const end = requiredNumber(entry.end, field + ".end", { min: (breaks.at(-1) ?? 0) + 1, max: bandSchema.end.maximum, integer: true });
    breaks.push(end);
    const unitPrice = requiredNumber(entry.unitPrice, field + ".unitPrice", { min: bandSchema.unitPrice.minimum, max: bandSchema.unitPrice.maximum, integer: true });
    return { group, end, unitPrice };
  });
  const breaks = [...ends.values()];
  if (breaks.some((group) => group.length < BAND_COUNTS.min || group.length > BAND_COUNTS.max)) {
    throw new TypeError(`Each plan requires ${BAND_COUNTS.min} to ${BAND_COUNTS.max} pricing bands`);
  }
  const ceiling = breaks[0].at(-1);
  if (breaks.some((group) => group.at(-1) !== ceiling)) throw new TypeError("All tariffs must end at the same usage quantity");
  return { ...presentationText(input), unit, priceUnit, plans, bands };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutGraduatedPricingCrossover(parameters, measureText, options, localize);
  return { body: React.createElement(GraduatedPricingCrossoverBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
