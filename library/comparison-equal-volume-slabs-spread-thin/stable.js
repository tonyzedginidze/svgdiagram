import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, equalAmountSums, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { SpreadThinSlabsBody, layoutSpreadThinSlabs } from "./comparison-equal-volume-slabs-spread-thin.jsx";

export const id = "comparison-equal-volume-slabs-spread-thin";

const LIMITS = Object.freeze({ options: { min: 2, max: 3 }, values: { min: 1, max: 12 }, name: 24, referenceLabel: 32, keyLabel: 18, prefix: 3, suffix: 8 });

export const systemInstruction = `Show one fixed total spread in ${LIMITS.options.min} to ${LIMITS.options.max} alternative ways, side by side on one shared floor: every allocation is a solid slab with the same footprint and a thickness equal to its amount, so each option holds the same volume, concentrated options stand as a few thick blocks and spread options as many thin films, and a supplied minimum effective amount marks which slabs are too thin. Use to argue focus against spreading: an investment budget over few or many bets, a team's attention over projects, marketing spend over channels, a grant pool over recipients.
Give the supplied currency prefix (up to ${LIMITS.prefix} characters, such as $ or €) and the common magnitude or unit suffix (up to ${LIMITS.suffix} characters, such as M, k or hours) when applicable, and budget, the supplied total every option spreads, in that magnitude.
Give referenceLine, the supplied minimum effective amount per allocation: its value in the same magnitude, label (1 to ${LIMITS.referenceLabel} characters, such as Minimum effective spend), belowLabel (1 to ${LIMITS.keyLabel} characters, such as too thin) for allocations below the minimum and aboveLabel (1 to ${LIMITS.keyLabel} characters, such as effective) for allocations at or above it.
Give the options in the request's order, each with a name of 1 to ${LIMITS.name} characters and values, its ${LIMITS.values.min} to ${LIMITS.values.max} positive allocation amounts in the same magnitude, which must add up exactly to budget. Use only supplied amounts; never invent, estimate or round them, and never invent a minimum.
${presentationInstruction("that names the decision or the budget being spread")}`;

const referenceProperties = {
  value: { type: "number", exclusiveMinimum: 0, description: "Minimum effective amount per allocation, in the same magnitude as budget." },
  label: { type: "string", minLength: 1, maxLength: LIMITS.referenceLabel },
  belowLabel: { type: "string", minLength: 1, maxLength: LIMITS.keyLabel },
  aboveLabel: { type: "string", minLength: 1, maxLength: LIMITS.keyLabel },
};
const optionProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  values: { type: "array", minItems: LIMITS.values.min, maxItems: LIMITS.values.max, items: { type: "number", exclusiveMinimum: 0 }, description: "Allocation amounts in the same magnitude as budget, adding up exactly to budget." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", maxLength: LIMITS.prefix },
    suffix: { type: "string", maxLength: LIMITS.suffix },
    budget: { type: "number", exclusiveMinimum: 0, description: "The supplied total every option spreads." },
    referenceLine: { type: "object", additionalProperties: false, properties: referenceProperties, required: ["value", "label", "belowLabel", "aboveLabel"] },
    options: {
      type: "array", minItems: LIMITS.options.min, maxItems: LIMITS.options.max,
      items: { type: "object", additionalProperties: false, properties: optionProperties, required: ["name", "values"] },
    },
  },
  required: ["budget", "referenceLine", "options"],
};

export const options = {
  accent: { type: "color", label: "Slab color", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

const positive = (value, field) => {
  const amount = requiredNumber(value, field, { min: 0 });
  if (amount <= 0) throw new TypeError(`${field} must be above 0`);
  return amount;
};

function validReference(value) {
  requireObject(value, "referenceLine");
  requireKnownFields(value, "referenceLine", referenceProperties);
  const reference = {
    value: positive(value.value, "referenceLine.value"),
    label: requiredText(value.label, "referenceLine.label", { max: LIMITS.referenceLabel }),
    belowLabel: requiredText(value.belowLabel, "referenceLine.belowLabel", { max: LIMITS.keyLabel }),
    aboveLabel: requiredText(value.aboveLabel, "referenceLine.aboveLabel", { max: LIMITS.keyLabel }),
  };
  requireDistinctText([reference.belowLabel, reference.aboveLabel], "referenceLine.belowLabel and referenceLine.aboveLabel");
  return reference;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const budget = positive(value.budget, "budget");
  const referenceLine = validReference(value.referenceLine);
  const spreads = requireList(value.options, "options", { ...LIMITS.options, noun: "options" }).map((option, index) => {
    const path = `options[${index}]`;
    requireObject(option, path);
    requireKnownFields(option, path, optionProperties);
    const values = requireList(option.values, `${path}.values`, { ...LIMITS.values, noun: "values" }).map((amount, at) => positive(amount, `${path}.values[${at}]`));
    if (!equalAmountSums(values, [budget])) throw new TypeError(`${path}.values add up to ${sumAmounts(values)}, not the budget ${budget}`);
    return { name: requiredText(option.name, `${path}.name`, { max: LIMITS.name }), values };
  });
  requireDistinctText(spreads.map((option) => option.name), "option names");
  return { ...presentationText(value), ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), budget, referenceLine, options: spreads };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSpreadThinSlabs(parameters, measureText, options, localize);
  return { body: React.createElement(SpreadThinSlabsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
