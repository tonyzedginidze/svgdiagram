import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { HarborTideBody, layoutHarborTide } from "./comparison-harbor-tide-boats-market-growth.jsx";

export const id = "comparison-harbor-tide-boats-market-growth";

const LIMITS = Object.freeze({ boats: { min: 3, max: 5 }, label: 20, referenceLabel: 28, valueLabel: 24, growth: { min: -100, max: 1000 } });

export const systemInstruction = `Show ${LIMITS.boats.min} to ${LIMITS.boats.max} items' growth against one shared reference growth as a harbor, a rising tide lifts all boats: the water stands at the reference growth on a tide staff, and each item is a moored boat whose painted load line sits exactly at its own growth on the same scale, so an item growing faster than the reference rides high and a slower one sits low, taking water. Use for product lines against their market, regions against national growth, funds against a benchmark index, stores against same-store sales, or teams against company-wide gains.
referenceLine is the tide: its label (1 to ${LIMITS.referenceLabel} characters) names the reference, such as Global SaaS market, and its value is the reference growth in percent, where 1 represents 1%, from ${LIMITS.growth.min} to ${LIMITS.growth.max}.
Give the boats in the order to show them from left to right, each with a distinct label (1 to ${LIMITS.label} characters) naming the item and a value: its growth in percent on the same basis and period as the reference, from ${LIMITS.growth.min} to ${LIMITS.growth.max}. Take every growth figure from the request; never invent or estimate one. Equal spacing shows order only; the drawing derives each difference from the reference.
valueLabel (1 to ${LIMITS.valueLabel} characters) names what the growth measures, such as Revenue growth, 2025.
${presentationInstruction("that names the items and the reference they are measured against")}`;

const growth = { type: "number", minimum: LIMITS.growth.min, maximum: LIMITS.growth.max };
const boatProperties = { label: { type: "string", minLength: 1, maxLength: LIMITS.label }, value: growth };
const referenceProperties = { label: { type: "string", minLength: 1, maxLength: LIMITS.referenceLabel }, value: growth };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    referenceLine: {
      type: "object", additionalProperties: false, properties: referenceProperties, required: ["label", "value"],
      description: "The shared reference growth drawn as the water level, in percent where 1 represents 1%.",
    },
    boats: {
      type: "array", minItems: LIMITS.boats.min, maxItems: LIMITS.boats.max, description: "Items from left to right, each a boat whose load line sits at its growth in percent.",
      items: { type: "object", additionalProperties: false, properties: boatProperties, required: ["label", "value"] },
    },
  },
  required: ["valueLabel", "referenceLine", "boats"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validGrowth(entry, path, maxLabel) {
  requireObject(entry, path);
  return {
    label: requiredText(entry.label, `${path}.label`, { max: maxLabel }),
    value: requiredNumber(entry.value, `${path}.value`, LIMITS.growth),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.referenceLine, "referenceLine");
  requireKnownFields(value.referenceLine, "referenceLine", referenceProperties);
  const referenceLine = validGrowth(value.referenceLine, "referenceLine", LIMITS.referenceLabel);
  const boats = requireList(value.boats, "boats", { ...LIMITS.boats, noun: "boats" }).map((boat, index) => {
    requireObject(boat, `boats[${index}]`);
    requireKnownFields(boat, `boats[${index}]`, boatProperties);
    return validGrowth(boat, `boats[${index}]`, LIMITS.label);
  });
  requireDistinctText(boats.map((boat) => boat.label), "boat labels");
  return { ...presentationText(value), valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }), referenceLine, boats };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutHarborTide(parameters, measureText, options, localize);
  return { body: React.createElement(HarborTideBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
