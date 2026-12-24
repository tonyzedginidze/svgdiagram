import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, decimalIntegerGrid, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { OceanBasinBody, layoutOceanBasin } from "./comparison-ocean-basin-pot-scope-capacity.jsx";

export const id = "comparison-ocean-basin-pot-scope-capacity";

// smallestCapacity: the least share of the total a pot can hold and still be drawn; smallestPart: the least share of the
// total a part needs for its ring to show in the basin.
const LIMITS = Object.freeze({
  parts: { min: 2, max: 4 }, heading: 24, periodLabel: 28, label: 24, unit: 24, amountMax: 1e12, smallestCapacity: 100, smallestPart: 10,
});

export const systemInstruction = `Show a whole scope as a wide, shallow basin of water and one period's delivery capacity as a small pot on a burner, both drawn to one volume scale, so the reader sees how many pots it takes to empty the basin; optional parts of the scope sit in the basin as nested rings. Use for data sources against a team's quarterly throughput, every market against one launch wave, a full migration against a sprint, or a programme's backlog against an annual budget.
Give wholeLabel (1 to ${LIMITS.heading} characters) naming the whole scope, and total, its amount. Give capacityLabel (1 to ${LIMITS.heading} characters) naming what one period delivers, and capacity, that amount; wholeLabel and capacityLabel must differ. Give periodLabel (1 to ${LIMITS.periodLabel} characters) heading the derived number of periods the total takes at this capacity, such as Quarters at this pace. Give unit (1 to ${LIMITS.unit} characters), what total, capacity and parts are measured in, such as data sources.
total and capacity are greater than 0 in the same unit; capacity is less than total and at least 1/${LIMITS.smallestCapacity} of it.
Optionally give ${LIMITS.parts.min} to ${LIMITS.parts.max} parts, the phases the scope is cut into in the order they would be done, each with a distinct label (1 to ${LIMITS.label} characters) and its value in the same unit, each at least 1/${LIMITS.smallestPart} of the total and together no more than the total. Give parts only when the request names them.
Take total, capacity and every part value from the request; never invent, estimate or round them. The ratio and the number of periods are derived from them.
${presentationInstruction("that names the scope against the capacity")}`;

const partProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.amountMax },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    wholeLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading, description: "Heading naming the whole scope." },
    total: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.amountMax, description: "The whole scope's amount, in unit." },
    capacityLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading, description: "Heading naming what one period delivers." },
    capacity: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.amountMax, description: "What one period delivers, in unit; less than total and at least 1/100 of it." },
    periodLabel: { type: "string", minLength: 1, maxLength: LIMITS.periodLabel, description: "Heading over the derived number of periods the total takes at this capacity." },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "What total, capacity and parts are measured in, such as data sources." },
    parts: {
      type: "array", minItems: LIMITS.parts.min, maxItems: LIMITS.parts.max,
      description: "Optional phases of the scope in the order they would be done, each at least 1/10 of the total, together no more than it.",
      items: { type: "object", additionalProperties: false, properties: partProperties, required: ["label", "value"] },
    },
  },
  required: ["wholeLabel", "total", "capacityLabel", "capacity", "periodLabel", "unit"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function positiveAmount(value, field) {
  const amount = requiredNumber(value, field, { min: 0, max: LIMITS.amountMax });
  if (amount === 0) throw new TypeError(`${field} must be greater than 0`);
  return amount;
}

function validPart(part, index) {
  const path = `parts[${index}]`;
  requireObject(part, path);
  requireKnownFields(part, path, partProperties);
  return { label: requiredText(part.label, `${path}.label`, { max: LIMITS.label }), value: positiveAmount(part.value, `${path}.value`) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const wholeLabel = requiredText(value.wholeLabel, "wholeLabel", { max: LIMITS.heading });
  const capacityLabel = requiredText(value.capacityLabel, "capacityLabel", { max: LIMITS.heading });
  requireDistinctText([wholeLabel, capacityLabel], "wholeLabel and capacityLabel");
  const total = positiveAmount(value.total, "total"), capacity = positiveAmount(value.capacity, "capacity");
  const parts = value.parts === undefined ? undefined : requireList(value.parts, "parts", { ...LIMITS.parts, noun: "parts" }).map(validPart);
  const [whole, delivered, ...shares] = decimalIntegerGrid([total, capacity, ...(parts ?? []).map((part) => part.value)]).values;
  if (delivered >= whole) throw new TypeError(`capacity ${capacity} must be less than total ${total}; the pot is drawn smaller than the basin`);
  if (delivered * BigInt(LIMITS.smallestCapacity) < whole) throw new TypeError(`capacity ${capacity} must be at least 1/${LIMITS.smallestCapacity} of total ${total} for the pot to be drawn to scale`);
  if (parts) {
    requireDistinctText(parts.map((part) => part.label), "part labels");
    shares.forEach((share, index) => {
      if (share * BigInt(LIMITS.smallestPart) < whole) throw new TypeError(`parts[${index}].value ${parts[index].value} must be at least 1/${LIMITS.smallestPart} of total ${total} for its ring to show`);
    });
    if (shares.reduce((sum, share) => sum + share, 0n) > whole) throw new TypeError(`parts add up to more than total ${total}; check the part values`);
  }
  return {
    ...presentationText(value),
    wholeLabel,
    total,
    capacityLabel,
    capacity,
    periodLabel: requiredText(value.periodLabel, "periodLabel", { max: LIMITS.periodLabel }),
    unit: requiredText(value.unit, "unit", { max: LIMITS.unit }),
    ...(parts ? { parts } : {}),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutOceanBasin(parameters, measureText, options, localize);
  return { body: React.createElement(OceanBasinBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
