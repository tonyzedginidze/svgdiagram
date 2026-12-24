import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { PaperStacksBody, layoutPaperStacks } from "./chart-paper-stacks-pending-documents.jsx";

export const id = "chart-paper-stacks-pending-documents";

const LIMITS = Object.freeze({
  bars: { min: 3, max: 6 }, bundles: 12, unitValue: 1000,
  label: 20, unit: 16, referenceLabel: 20, keyLabel: 18,
});

export const systemInstruction = `Show a pile-up of countable work waiting in a few named places as stacks of paper on a desk: each stack is built from banded bundles, one per stated number of items, with a thinner loose bundle on top for any remainder, so stack height is the count to scale; a note on each stack gives its exact count, and a dashed limit line runs across the stacks with the notes of stacks above it marked over the limit. Use for documents pending approval by department, open tickets by support team, unprocessed invoices by region, applications waiting by programme or unread reports by desk.
Give unit (1 to ${LIMITS.unit} characters), what one item is, in the plural, such as documents or tickets, and unitValue, the whole number of items one bundle holds (1 to ${LIMITS.unitValue}), chosen so no stack needs more than ${LIMITS.bundles} bundles: counts 84 and 47 with unitValue 10 draw 8 bundles with a loose 4 and 4 bundles with a loose 7.
Give referenceLine, the supplied limit: its value, a whole count of items no higher than ${LIMITS.bundles} bundles, label (1 to ${LIMITS.referenceLabel} characters) naming the line, such as Review limit, belowLabel (1 to ${LIMITS.keyLabel}) for stacks at or below it, such as Within limit, and aboveLabel (1 to ${LIMITS.keyLabel}) for stacks above it, such as Over limit.
Give ${LIMITS.bars.min} to ${LIMITS.bars.max} bars in the request's order, each with a distinct label of 1 to ${LIMITS.label} characters naming the place the items wait and value, its whole count of items from 1. Use only supplied counts and limits; never invent, estimate or round them.
${presentationInstruction("that names the waiting work")}`;

const referenceProperties = {
  value: { type: "integer", minimum: 1, maximum: LIMITS.bundles * LIMITS.unitValue },
  label: { type: "string", minLength: 1, maxLength: LIMITS.referenceLabel },
  belowLabel: { type: "string", minLength: 1, maxLength: LIMITS.keyLabel },
  aboveLabel: { type: "string", minLength: 1, maxLength: LIMITS.keyLabel },
};
const barProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "integer", minimum: 1, maximum: LIMITS.bundles * LIMITS.unitValue, description: "Whole count of items; one banded bundle drawn per unitValue items, the remainder as a loose top bundle." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    unitValue: { type: "number", minimum: 1, maximum: LIMITS.unitValue, description: "Whole number of items one bundle holds." },
    referenceLine: { type: "object", additionalProperties: false, properties: referenceProperties, required: ["value", "label", "belowLabel", "aboveLabel"] },
    bars: {
      type: "array", minItems: LIMITS.bars.min, maxItems: LIMITS.bars.max,
      items: { type: "object", additionalProperties: false, properties: barProperties, required: ["label", "value"] },
    },
  },
  required: ["unit", "unitValue", "referenceLine", "bars"],
};

export const options = {
  accent: { type: "color", label: "Bundle band accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

const requireBundles = (count, unitValue, path) => {
  if (count / unitValue > LIMITS.bundles) throw new TypeError(`${path} must be at most ${LIMITS.bundles} bundles of unitValue`);
  return count;
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const unit = requiredText(value.unit, "unit", { max: LIMITS.unit });
  const unitValue = requiredNumber(value.unitValue, "unitValue", { min: 1, max: LIMITS.unitValue, integer: true });
  requireObject(value.referenceLine, "referenceLine");
  requireKnownFields(value.referenceLine, "referenceLine", referenceProperties);
  const referenceLine = {
    value: requireBundles(requiredNumber(value.referenceLine.value, "referenceLine.value", { min: 1, integer: true }), unitValue, "referenceLine.value"),
    label: requiredText(value.referenceLine.label, "referenceLine.label", { max: LIMITS.referenceLabel }),
    belowLabel: requiredText(value.referenceLine.belowLabel, "referenceLine.belowLabel", { max: LIMITS.keyLabel }),
    aboveLabel: requiredText(value.referenceLine.aboveLabel, "referenceLine.aboveLabel", { max: LIMITS.keyLabel }),
  };
  requireDistinctText([referenceLine.belowLabel, referenceLine.aboveLabel], "referenceLine key labels");
  const bars = requireList(value.bars, "bars", { ...LIMITS.bars, noun: "bars" }).map((bar, index) => {
    const path = `bars[${index}]`;
    requireObject(bar, path);
    requireKnownFields(bar, path, barProperties);
    return {
      label: requiredText(bar.label, `${path}.label`, { max: LIMITS.label }),
      value: requireBundles(requiredNumber(bar.value, `${path}.value`, { min: 1, integer: true }), unitValue, `${path}.value`),
    };
  });
  requireDistinctText(bars.map((bar) => bar.label), "bar labels");
  return { ...presentationText(value), unit, unitValue, referenceLine, bars };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPaperStacks(parameters, measureText, options, localize);
  return { body: React.createElement(PaperStacksBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
