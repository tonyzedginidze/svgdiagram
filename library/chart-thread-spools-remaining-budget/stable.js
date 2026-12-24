import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { MIN_WOUND, ThreadSpoolsBody, layoutThreadSpools, threadRadius } from "./chart-thread-spools-remaining-budget.jsx";

export const id = "chart-thread-spools-remaining-budget";

const LIMITS = Object.freeze({ spools: { min: 3, max: 6 }, label: 22, heading: 14, prefix: 3, suffix: 12 });

export const systemInstruction = `Show ${LIMITS.spools.min} to ${LIMITS.spools.max} line items that each started with their own amount and have some of it left, as a row of wooden thread spools: the wound thread's cross-section area is the amount left, and a dashed ring marks where the original amount reached, all on one shared scale, so items running thin show a wide gap. It suits remaining budget per team or cost line, hours left per contract, stock left per product, credits left per account, or leave days left per person. Give optional prefix (1–${LIMITS.prefix} characters, the common currency marker) and optional suffix (1–${LIMITS.suffix} characters, the common unit or magnitude) only when the request states them. Give valueLabel, 1–${LIMITS.heading} characters, naming the amount left in the request's terms, such as Left or Remaining, and capacityLabel, 1–${LIMITS.heading} characters, naming the original amount, such as Budget or Allocated. Give the spools in the request's order, each with a distinct label of 1–${LIMITS.label} characters naming the item, capacity, its original amount as a finite number above zero, and value, the amount left, from zero up to capacity, all in one common unit. The diagram derives each share left, so never add it yourself. Never invent amounts: every number comes from the request. ${presentationInstruction("that names the items and how much of each is left")}`;

const spoolProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  capacity: { type: "number", exclusiveMinimum: 0, description: "The item's original amount; its dashed ring encloses this much thread area on the shared scale." },
  value: { type: "number", minimum: 0, description: "The amount left, from 0 up to capacity; the wound thread's cross-section area." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    capacityLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    spools: {
      type: "array",
      minItems: LIMITS.spools.min,
      maxItems: LIMITS.spools.max,
      items: { type: "object", additionalProperties: false, properties: spoolProperties, required: ["label", "capacity", "value"] },
    },
  },
  required: ["valueLabel", "capacityLabel", "spools"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  colors: { ...DESIGN_STYLE_OPTIONS.colors, label: "Thread colors", default: "palette" },
  accent: { type: "color", label: "Accent", optional: true },
};

function validSpool(item, index) {
  const path = `spools[${index}]`;
  requireObject(item, path);
  requireKnownFields(item, path, spoolProperties);
  const capacity = requiredNumber(item.capacity, `${path}.capacity`);
  if (capacity <= 0) throw new TypeError(`${path}.capacity must be a finite number above zero`);
  const value = requiredNumber(item.value, `${path}.value`, { min: 0, max: capacity });
  return { label: requiredText(item.label, `${path}.label`, { max: LIMITS.label }), capacity, value };
}

export function validate(input) {
  requireObject(input, "parameters");
  requireKnownFields(input, "parameters", responseSchema.properties);
  const spools = requireList(input.spools, "spools", { ...LIMITS.spools, noun: "spools" }).map(validSpool);
  requireDistinctText(spools.map((spool) => spool.label), "Spool labels");
  const largest = Math.max(...spools.map((spool) => spool.capacity));
  const core = threadRadius(0, largest);
  spools.forEach((spool, index) => {
    if (threadRadius(spool.capacity, largest) - core < MIN_WOUND.capacity) throw new TypeError(`spools[${index}].capacity is too small beside the largest capacity to draw its ring visibly`);
    if (spool.value > 0 && threadRadius(spool.value, largest) - core < MIN_WOUND.value) throw new TypeError(`spools[${index}].value is too small beside the largest capacity to draw its thread visibly`);
  });
  const valueLabel = requiredText(input.valueLabel, "valueLabel", { max: LIMITS.heading });
  const capacityLabel = requiredText(input.capacityLabel, "capacityLabel", { max: LIMITS.heading });
  requireDistinctText([valueLabel, capacityLabel], "valueLabel and capacityLabel");
  const units = {};
  for (const key of ["prefix", "suffix"]) {
    const text = optionalText(input[key], key, { max: LIMITS[key] });
    if (text !== undefined) units[key] = text;
  }
  return { ...presentationText(input), ...units, valueLabel, capacityLabel, spools };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutThreadSpools(parameters, measureText, options, localize);
  return { body: React.createElement(ThreadSpoolsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
