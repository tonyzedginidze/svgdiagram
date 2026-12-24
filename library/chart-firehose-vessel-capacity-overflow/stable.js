import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber,
  requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { FirehoseVesselBody, layoutFirehoseVessels } from "./chart-firehose-vessel-capacity-overflow.jsx";

export const id = "chart-firehose-vessel-capacity-overflow";

// smallestInflow, smallestCapacity, smallestExcess: the least share of the largest inflow, capacity and inflow that a
// stream, a glass and an overflow sheet need to stay visible at their shared scales.
const LIMITS = Object.freeze({
  periods: { min: 1, max: 4 }, label: 14, heading: 16, unit: 24, amountMax: 1e12, smallestInflow: 1 / 8, smallestCapacity: 1 / 8, smallestExcess: 1 / 16,
});

export const systemInstruction = `Show, for one to four periods side by side, how much arrives against how much can be absorbed: a nozzle aims a stream as wide as each period's inflow into a glass as tall as that period's capacity; the glass fills to what it absorbs and the excess overflows into a pool on the floor sized by the overflow. Use for material delivered against what a new hire absorbs per onboarding week, tickets received against support capacity, data ingested against processing throughput, leads against sales follow-up, or requests against review bandwidth.
Give inflowLabel (1 to ${LIMITS.heading} characters) naming what arrives, capacityLabel (1 to ${LIMITS.heading} characters) naming what can be absorbed, and excessLabel (1 to ${LIMITS.heading} characters) naming the amount that does not fit, all distinct. Give unit (1 to ${LIMITS.unit} characters), what every amount is measured in, such as tickets or hours of material.
Give ${LIMITS.periods.min} to ${LIMITS.periods.max} periods in time order, each with a distinct label (1 to ${LIMITS.label} characters, such as Week 1 or Q3), its inflow and its capacity, both greater than 0 in the same unit. Every inflow must be at least 1/8 of the largest inflow, every capacity at least 1/8 of the largest capacity, and any period whose inflow exceeds its capacity must exceed it by at least 1/16 of the largest inflow.
Take every inflow and capacity from the request; never invent, estimate or round them. The overflow is derived from them.
${presentationInstruction("that names what arrives faster than it can be absorbed")}`;

const periodProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  inflow: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.amountMax },
  capacity: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.amountMax },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    inflowLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading, description: "Heading naming what arrives each period." },
    capacityLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading, description: "Heading naming what can be absorbed each period." },
    excessLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading, description: "Heading naming the derived amount that does not fit." },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "What every amount is measured in, such as tickets." },
    periods: {
      type: "array", minItems: LIMITS.periods.min, maxItems: LIMITS.periods.max, description: "Periods in time order, each with its supplied inflow and capacity.",
      items: { type: "object", additionalProperties: false, properties: periodProperties, required: ["label", "inflow", "capacity"] },
    },
  },
  required: ["inflowLabel", "capacityLabel", "excessLabel", "unit", "periods"],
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

function validPeriod(period, index) {
  const path = `periods[${index}]`;
  requireObject(period, path);
  requireKnownFields(period, path, periodProperties);
  return {
    label: requiredText(period.label, `${path}.label`, { max: LIMITS.label }),
    inflow: positiveAmount(period.inflow, `${path}.inflow`),
    capacity: positiveAmount(period.capacity, `${path}.capacity`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const headings = ["inflowLabel", "capacityLabel", "excessLabel"].map((field) => requiredText(value[field], field, { max: LIMITS.heading }));
  requireDistinctText(headings, "inflowLabel, capacityLabel and excessLabel");
  const periods = requireList(value.periods, "periods", { ...LIMITS.periods, noun: "periods" }).map(validPeriod);
  requireDistinctText(periods.map((period) => period.label), "period labels");
  const largestInflow = Math.max(...periods.map((period) => period.inflow));
  const largestCapacity = Math.max(...periods.map((period) => period.capacity));
  periods.forEach((period, index) => {
    if (period.inflow < largestInflow * LIMITS.smallestInflow) throw new TypeError(`periods[${index}].inflow must be at least 1/8 of ${largestInflow}, the largest inflow, for its stream to be drawn to scale`);
    if (period.capacity < largestCapacity * LIMITS.smallestCapacity) throw new TypeError(`periods[${index}].capacity must be at least 1/8 of ${largestCapacity}, the largest capacity, for its glass to be drawn to scale`);
    const excess = sumAmounts([period.inflow, -period.capacity]);
    if (excess > 0 && excess < largestInflow * LIMITS.smallestExcess) {
      throw new TypeError(`periods[${index}] overflows by ${excess}, less than 1/16 of ${largestInflow}, the largest inflow, too little to draw; check its inflow and capacity`);
    }
  });
  return {
    ...presentationText(value),
    inflowLabel: headings[0],
    capacityLabel: headings[1],
    excessLabel: headings[2],
    unit: requiredText(value.unit, "unit", { max: LIMITS.unit }),
    periods,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFirehoseVessels(parameters, measureText, options, localize);
  return { body: React.createElement(FirehoseVesselBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
