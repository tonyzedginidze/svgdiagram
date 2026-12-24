import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireChoice, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { RackElevationBody, layoutRackElevation } from "./infrastructure-rack-elevation.jsx";

const RACK = { min: 8, max: 48 };
const DEVICES = { min: 0, max: 15, noun: "devices" };
const DEVICE_HEIGHT = { min: 1, max: 12 };
const DEVICE_LABEL = 23;
const MAX_BUDGET = 1000000;
const MAX_WATTS = 100000;
const KINDS = ["server", "storage", "switch"];
const deviceFields = {
  label: { type: "string", minLength: 1, maxLength: DEVICE_LABEL },
  kind: { type: "string", enum: KINDS },
  start: { type: "integer", minimum: 1, maximum: RACK.max },
  quantity: { type: "integer", minimum: DEVICE_HEIGHT.min, maximum: DEVICE_HEIGHT.max },
  watts: { type: "number", minimum: 0, maximum: MAX_WATTS },
};

export const id = "infrastructure-rack-elevation";
export const systemInstruction = `Show a front elevation of one equipment rack with an exact slot grid and a summary of contiguous expansion space and planned electrical load. It suits server cabinets, network closets and appliance racks. Give the supplied capacity in rack units (${RACK.min}–${RACK.max} U) and powerBudget in watts (0–${MAX_BUDGET}). Give 0–${DEVICES.max} installed devices, each with a distinct label up to ${DEVICE_LABEL} characters, kind (${KINDS.join(", ")}), start (the lowest occupied rack unit, counting U1 at the bottom), quantity (height in whole rack units, ${DEVICE_HEIGHT.min}–${DEVICE_HEIGHT.max}), and watts (its declared planning load, 0–${MAX_WATTS}). All device ranges fit inside the rack and never overlap. Use an empty list for an explicitly empty rack and zero loads only when supplied. Equipment faces are schematic; exact position and height come only from the supplied slot allocations. The key follows elevation order. Headroom and the largest free range are derived. Never invent allocations, device classes, capacities or power values. ${presentationInstruction("that names the rack")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    capacity: { type: "integer", minimum: RACK.min, maximum: RACK.max },
    powerBudget: { type: "number", minimum: 0, maximum: MAX_BUDGET },
    devices: {
      type: "array", minItems: DEVICES.min, maxItems: DEVICES.max,
      items: { type: "object", additionalProperties: false, properties: deviceFields, required: Object.keys(deviceFields) },
    },
  },
  required: ["capacity", "powerBudget", "devices"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const capacity = requiredNumber(input.capacity, "capacity", { ...RACK, integer: true });
  const powerBudget = requiredNumber(input.powerBudget, "powerBudget", { min: 0, max: MAX_BUDGET });
  const devices = requireList(input.devices, "devices", DEVICES).map((item, i) => {
    const field = `devices[${i}]`;
    requireKnownFields(item, field, deviceFields);
    return {
      label: requiredText(item.label, `${field}.label`, { max: DEVICE_LABEL }),
      kind: requireChoice(item.kind, `${field}.kind`, KINDS),
      start: requiredNumber(item.start, `${field}.start`, { min: 1, max: capacity, integer: true }),
      quantity: requiredNumber(item.quantity, `${field}.quantity`, { ...DEVICE_HEIGHT, integer: true }),
      watts: requiredNumber(item.watts, `${field}.watts`, { min: 0, max: MAX_WATTS }),
    };
  });
  requireDistinctText(devices.map(({ label }) => label), "device labels");

  const occupied = new Set();
  for (const { label, start, quantity } of devices) {
    const end = start + quantity - 1;
    if (end > capacity) throw new TypeError(`${label} would extend past U${capacity}`);
    for (let slot = start; slot <= end; slot++) {
      if (occupied.has(slot)) throw new TypeError(`Rack-unit allocations overlap at U${slot}`);
      occupied.add(slot);
    }
  }
  return { ...presentationText(input), capacity, powerBudget, devices };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRackElevation(parameters, measureText, options, localize);
  return { body: React.createElement(RackElevationBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
