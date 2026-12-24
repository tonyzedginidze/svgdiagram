import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { BAY_SLOTS, ContainerShipBody, layoutContainerShip } from "./chart-container-ship-loaded-bays.jsx";

export const id = "chart-container-ship-loaded-bays";

const LIMITS = Object.freeze({ min: 2, max: 5, label: 22, unit: 20, totalLabel: 18, remainingLabel: 18, minBays: 2, maxBays: 8 });
const CAPACITY = Object.freeze({ min: LIMITS.minBays * BAY_SLOTS, max: LIMITS.maxBays * BAY_SLOTS });

export const systemInstruction = `Show how one fixed capacity counted in whole units is taken up as a container ship being loaded: one container per unit, colored by category and stowed in category order bay by bay from the bridge, with every unit of capacity still free standing as an empty slot, and a key giving each category's count, the free units and the loaded total against capacity. Use it for developer-weeks of a quarter by kind of work, seats of a programme by cohort, warehouse pallet positions by client, ad slots sold by advertiser, or beds by ward.
Give unit, up to ${LIMITS.unit} characters, naming what one container stands for in the plural (such as developer-weeks or pallets). Give capacity, the supplied whole number of units available, from ${CAPACITY.min} to ${CAPACITY.max}. Give totalLabel, up to ${LIMITS.totalLabel} characters, naming the loaded total (such as Booked), and remainingLabel, up to ${LIMITS.remainingLabel} characters, naming the capacity still free (such as Unused).
Give segments, ${LIMITS.min} to ${LIMITS.max}, in the order they are loaded, each with a distinct label up to ${LIMITS.label} characters and value, the supplied whole number of units it takes, at least 1. The values together must not exceed capacity. Use only supplied numbers; never invent, round or rescale them.
${presentationInstruction("that names the capacity being loaded")}`;

const segmentProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Category name." },
  value: { type: "integer", minimum: 1, maximum: CAPACITY.max, description: "Supplied whole number of units the category takes, one container each." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "What one container stands for, in the plural." },
    capacity: { type: "integer", minimum: CAPACITY.min, maximum: CAPACITY.max, description: "Supplied whole number of units available; the segments together are at most this." },
    totalLabel: { type: "string", minLength: 1, maxLength: LIMITS.totalLabel, description: "Name of the loaded total." },
    remainingLabel: { type: "string", minLength: 1, maxLength: LIMITS.remainingLabel, description: "Name of the capacity still free." },
    segments: {
      type: "array",
      minItems: LIMITS.min,
      maxItems: LIMITS.max,
      description: "Categories in loading order.",
      items: { type: "object", additionalProperties: false, properties: segmentProperties, required: ["label", "value"] },
    },
  },
  required: ["unit", "capacity", "totalLabel", "remainingLabel", "segments"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const capacity = requiredNumber(value.capacity, "capacity", { min: CAPACITY.min, max: CAPACITY.max, integer: true });
  const segments = requireList(value.segments, "segments", { min: LIMITS.min, max: LIMITS.max, noun: "segments" }).map((segment, index) => {
    const path = `segments[${index}]`;
    requireObject(segment, path);
    requireKnownFields(segment, path, segmentProperties);
    return {
      label: requiredText(segment.label, `${path}.label`, { max: LIMITS.label }),
      value: requiredNumber(segment.value, `${path}.value`, { min: 1, max: CAPACITY.max, integer: true }),
    };
  });
  requireDistinctText(segments.map((segment) => segment.label), "segment labels");
  const loaded = sumAmounts(segments.map((segment) => segment.value));
  if (loaded > capacity) throw new TypeError(`segments total ${loaded}, above capacity ${capacity}; give a capacity at least as large as the segments together`);
  return {
    ...presentationText(value),
    unit: requiredText(value.unit, "unit", { max: LIMITS.unit }),
    capacity,
    totalLabel: requiredText(value.totalLabel, "totalLabel", { max: LIMITS.totalLabel }),
    remainingLabel: requiredText(value.remainingLabel, "remainingLabel", { max: LIMITS.remainingLabel }),
    segments,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutContainerShip(parameters, measureText, options, localize);
  return { body: React.createElement(ContainerShipBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
