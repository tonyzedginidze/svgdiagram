import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireDistinctText,
  requireKnownFields, requireList, requireObject, requiredExactText, requiredNumber,
} from "svgdiagram-ai/kit";
import { DEVICE_KINDS, RackRowBody, layoutRackRow } from "./infrastructure-rack-row-device-fronts.jsx";

export const id = "infrastructure-rack-row-device-fronts";

const LIMITS = Object.freeze({
  racks: { min: 2, max: 4, noun: "racks" },
  devices: { min: 0, max: 64, noun: "devices" },
  name: 12,
  capacity: { min: 12, max: 48 },
  quantity: { min: 1, max: 12 },
  powerBudget: { min: 1, max: 1000000 },
  watts: { min: 0, max: 100000 },
});

export const systemInstruction = `Show a row of ${LIMITS.racks.min} to ${LIMITS.racks.max} equipment racks side by side as projected cabinets with numbered front rails, each installed device drawn as a front panel of its kind at its exact rack units and every free unit as a blanking plate. Under each rack the derived free units, its largest contiguous gap and its summed planning load against its power budget sit on one shared scale. Use it to compare where new equipment fits across server cabinets, network closets, lab racks or edge sites.
Give racks in the row's left-to-right order, each with name (1 to ${LIMITS.name} characters, distinct), capacity (usable height in whole rack units, ${LIMITS.capacity.min} to ${LIMITS.capacity.max}) and powerBudget (usable electrical budget in watts, ${LIMITS.powerBudget.min} to ${LIMITS.powerBudget.max}). Give ${LIMITS.devices.min} to ${LIMITS.devices.max} devices, each with group (the exact name of its rack), kind (${DEVICE_KINDS.join(", ")}), start (its lowest occupied rack unit, U1 at the bottom), quantity (height in whole rack units, ${LIMITS.quantity.min} to ${LIMITS.quantity.max}) and watts (its declared planning load, ${LIMITS.watts.min} to ${LIMITS.watts.max}). Devices fit inside their rack and never overlap. Free units, gaps and rack loads are derived; never invent devices, positions, capacities or power values.
${presentationInstruction("that names the row or the placement question")}`;

const rackFields = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name, description: "Rack name, shown on its top cap." },
  capacity: { type: "integer", minimum: LIMITS.capacity.min, maximum: LIMITS.capacity.max, description: "Usable height in rack units." },
  powerBudget: { type: "number", minimum: LIMITS.powerBudget.min, maximum: LIMITS.powerBudget.max, description: "Usable electrical budget in watts." },
};
const deviceFields = {
  group: { type: "string", minLength: 1, maxLength: LIMITS.name, description: "Exact name of the rack holding the device." },
  kind: { type: "string", enum: DEVICE_KINDS },
  start: { type: "integer", minimum: 1, maximum: LIMITS.capacity.max, description: "Lowest occupied rack unit, U1 at the bottom." },
  quantity: { type: "integer", minimum: LIMITS.quantity.min, maximum: LIMITS.quantity.max, description: "Height in whole rack units." },
  watts: { type: "number", minimum: LIMITS.watts.min, maximum: LIMITS.watts.max, description: "Declared planning load in watts." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    racks: {
      type: "array", minItems: LIMITS.racks.min, maxItems: LIMITS.racks.max, description: "Racks in the row's left-to-right order.",
      items: { type: "object", additionalProperties: false, properties: rackFields, required: Object.keys(rackFields) },
    },
    devices: {
      type: "array", minItems: LIMITS.devices.min, maxItems: LIMITS.devices.max, description: "Installed devices, each naming its rack.",
      items: { type: "object", additionalProperties: false, properties: deviceFields, required: Object.keys(deviceFields) },
    },
  },
  required: ["racks", "devices"],
};

export const options = { typography: DESIGN_STYLE_OPTIONS.typography, spacing: DESIGN_STYLE_OPTIONS.spacing };

function validRack(rack, index) {
  const field = `racks[${index}]`;
  requireKnownFields(requireObject(rack, field), field, rackFields);
  return {
    name: requiredExactText(rack.name, `${field}.name`, { max: LIMITS.name }),
    capacity: requiredNumber(rack.capacity, `${field}.capacity`, { ...LIMITS.capacity, integer: true }),
    powerBudget: requiredNumber(rack.powerBudget, `${field}.powerBudget`, LIMITS.powerBudget),
  };
}

export function validate(input) {
  requireKnownFields(requireObject(input, "parameters"), "parameters", responseSchema.properties);
  const racks = requireList(input.racks, "racks", LIMITS.racks).map(validRack);
  requireDistinctText(racks.map(({ name }) => name), "rack names");
  const capacities = new Map(racks.map(({ name, capacity }) => [name, capacity]));
  const occupied = new Map(racks.map(({ name }) => [name, new Set()]));
  const devices = requireList(input.devices, "devices", LIMITS.devices).map((device, index) => {
    const field = `devices[${index}]`;
    requireKnownFields(requireObject(device, field), field, deviceFields);
    const group = requiredExactText(device.group, `${field}.group`, { max: LIMITS.name });
    if (!capacities.has(group)) throw new TypeError(`${field}.group must be the exact name of a rack: ${[...capacities.keys()].join(", ")}`);
    const capacity = capacities.get(group);
    const start = requiredNumber(device.start, `${field}.start`, { min: 1, max: capacity, integer: true });
    const quantity = requiredNumber(device.quantity, `${field}.quantity`, { ...LIMITS.quantity, integer: true });
    if (start + quantity - 1 > capacity) throw new TypeError(`${field} would extend past U${capacity} of ${group}`);
    for (let unit = start; unit < start + quantity; unit++) {
      if (occupied.get(group).has(unit)) throw new TypeError(`Devices overlap at U${unit} of ${group}`);
      occupied.get(group).add(unit);
    }
    return {
      group, kind: requireChoice(device.kind, `${field}.kind`, DEVICE_KINDS), start, quantity,
      watts: requiredNumber(device.watts, `${field}.watts`, LIMITS.watts),
    };
  });
  return { ...presentationText(input), racks, devices };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRackRow(parameters, measureText, options, localize);
  return { body: React.createElement(RackRowBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
