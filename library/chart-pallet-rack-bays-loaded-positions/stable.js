import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { PalletRackBody, layoutPalletRack } from "./chart-pallet-rack-bays-loaded-positions.jsx";

export const id = "chart-pallet-rack-bays-loaded-positions";

const LIMITS = Object.freeze({ resources: { min: 3, max: 5 }, label: 24, capacity: { min: 2, max: 10 }, unit: 16, valueLabel: 16, remainingLabel: 16 });

export const systemInstruction = `Show how full several storage or capacity blocks are as one run of warehouse pallet racking: one bay per resource, left to right in the given order, each with two pallet positions per beam level, so a bay is as tall as its capacity; one loaded pallet with cartons per occupied position, filled from the bottom left, and a dashed outline for each free position, with each bay's derived share in use beside it and a key totaling the run. Use for whole-unit occupancy against a capacity per resource: pallet positions in use per warehouse zone or client, storage slots taken per site, team capacity slots booked per squad, server or locker slots in use per room.
Give unit, the plural noun the positions count (1 to ${LIMITS.unit} characters, such as pallet positions); valueLabel, the name of the occupied state (1 to ${LIMITS.valueLabel} characters, such as Loaded); remainingLabel, the name of the derived free capacity (1 to ${LIMITS.remainingLabel} characters, such as Free); and resources, ${LIMITS.resources.min} to ${LIMITS.resources.max} bays in the request's order, each with a distinct label (1 to ${LIMITS.label} characters), capacity, the supplied number of positions, an even whole number from ${LIMITS.capacity.min} to ${LIMITS.capacity.max} since every level holds two, and value, the supplied whole number of positions occupied, from 0 up to its capacity. Use only supplied counts; never invent, round or rescale them. Shares and totals are derived.
${presentationInstruction("that names what is stored against its capacity")}`;

const resourceProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Bay name." },
  capacity: { type: "integer", minimum: LIMITS.capacity.min, maximum: LIMITS.capacity.max, description: "Supplied number of positions, even: 8 draws four levels of two." },
  value: { type: "integer", minimum: 0, maximum: LIMITS.capacity.max, description: "Supplied number of positions occupied, at most the capacity." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun the positions count." },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel, description: "Name of the occupied state." },
    remainingLabel: { type: "string", minLength: 1, maxLength: LIMITS.remainingLabel, description: "Name of the derived free capacity." },
    resources: {
      type: "array",
      minItems: LIMITS.resources.min,
      maxItems: LIMITS.resources.max,
      description: "Bays, left to right in the request's order.",
      items: { type: "object", additionalProperties: false, properties: resourceProperties, required: ["label", "capacity", "value"] },
    },
  },
  required: ["unit", "valueLabel", "remainingLabel", "resources"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Upright accent", optional: true },
};

function validResource(resource, index) {
  const path = `resources[${index}]`;
  requireKnownFields(requireObject(resource, path), path, resourceProperties);
  const capacity = requiredNumber(resource.capacity, `${path}.capacity`, { ...LIMITS.capacity, integer: true });
  if (capacity % 2) throw new TypeError(`${path}.capacity ${capacity} is odd; every rack level holds two positions, so give an even capacity`);
  return {
    label: requiredText(resource.label, `${path}.label`, { max: LIMITS.label }),
    capacity,
    value: requiredNumber(resource.value, `${path}.value`, { min: 0, max: capacity, integer: true }),
  };
}

export function validate(value) {
  requireKnownFields(requireObject(value, "parameters"), "parameters", responseSchema.properties);
  const resources = requireList(value.resources, "resources", { ...LIMITS.resources, noun: "resources" }).map(validResource);
  requireDistinctText(resources.map((resource) => resource.label), "resource labels");
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel });
  const remainingLabel = requiredText(value.remainingLabel, "remainingLabel", { max: LIMITS.remainingLabel });
  requireDistinctText([valueLabel, remainingLabel], "state labels");
  return { ...presentationText(value), unit: requiredText(value.unit, "unit", { max: LIMITS.unit }), valueLabel, remainingLabel, resources };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPalletRack(parameters, measureText, options, localize);
  return { body: React.createElement(PalletRackBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
