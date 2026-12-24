import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList, requiredExactText, requiredNumber,
} from "svgdiagram-ai/kit";
import { layoutContainerDischargeBay, ContainerDischargeBayBody } from "./logistics-container-discharge-bay.jsx";

export const id = "logistics-container-discharge-bay";
const LIMITS = { stacks: 10, tiers: 6, ports: 5, name: 20, id: 12 };
const portsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": LIMITS.name},
};
const containersFields = {
  id: {"type": "string", "minLength": 1, "maxLength": LIMITS.id},
  stack: {"type": "integer", "minimum": 1, "maximum": LIMITS.stacks},
  tier: {"type": "integer", "minimum": 1, "maximum": LIMITS.tiers},
  to: {"type": "string", "minLength": 1, "maxLength": LIMITS.name},
};
export const systemInstruction = `Show a ship bay in transverse section beside the exact discharge sequence; flag boxes sitting above cargo due to discharge at an earlier port. Give 1–${LIMITS.stacks} stacks (numbered left to right) and tiersHigh of 1–${LIMITS.tiers} (numbered bottom to top). Give 1–${LIMITS.ports} exact port labels up to ${LIMITS.name} characters in the supplied discharge order. Give 0–${LIMITS.stacks * LIMITS.tiers} containers, each with a unique exact id up to ${LIMITS.id} characters, stack and tier within the bay, and to exactly naming a declared destination. Every position is unique and any box above the bottom needs support directly below. Preserve empty positions and port calls with zero assigned cargo. The bay assumes identical dry containers and vertical removal only. Boxes obstructing one or more earlier discharges are counted once by their own destination port. Counts never estimate crane movements. Do not invent cargo coordinates, ports or identities. ${presentationInstruction("that names the vessel bay and port rotation")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stacks: {"type": "integer", "minimum": 1, "maximum": LIMITS.stacks},
    tiersHigh: {"type": "integer", "minimum": 1, "maximum": LIMITS.tiers},
    ports: { type: "array", minItems: 1, maxItems: LIMITS.ports, items: { type: "object", additionalProperties: false, properties: portsFields, required: Object.keys(portsFields) } },
    containers: { type: "array", minItems: 0, maxItems: LIMITS.stacks * LIMITS.tiers, items: { type: "object", additionalProperties: false, properties: containersFields, required: Object.keys(containersFields) } },
  },
  required: ["stacks", "tiersHigh", "ports", "containers"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const stacks = requiredNumber(input.stacks, "stacks", { min: 1, max: LIMITS.stacks, integer: true });
  const tiersHigh = requiredNumber(input.tiersHigh, "tiersHigh", { min: 1, max: LIMITS.tiers, integer: true });
  const ports = requireList(input.ports, "ports", { min: 1, max: LIMITS.ports, noun: "ports" }).map((item, i) => {
    const field = `ports[${i}]`;
    requireKnownFields(item, field, portsFields);
    return {
      label: requiredExactText(item.label, field + ".label", { max: LIMITS.name }),
    };
  });
  const containers = requireList(input.containers, "containers", { min: 0, max: LIMITS.stacks * LIMITS.tiers, noun: "containers" }).map((item, i) => {
    const field = `containers[${i}]`;
    requireKnownFields(item, field, containersFields);
    return {
      id: requiredExactText(item.id, field + ".id", { max: LIMITS.id }),
      stack: requiredNumber(item.stack, field + ".stack", { min: 1, max: stacks, integer: true }),
      tier: requiredNumber(item.tier, field + ".tier", { min: 1, max: tiersHigh, integer: true }),
      to: requiredExactText(item.to, field + ".to", { max: LIMITS.name }),
    };
  });

  const destinations = new Set(ports.map(({ label }) => label));
  if (destinations.size !== ports.length) throw new TypeError("Port labels must be unique exact names");
  if (new Set(containers.map(({ id }) => id)).size !== containers.length) {
    throw new TypeError("Container IDs must be unique exact values");
  }
  const position = (stack, tier) => (tier - 1) * stacks + stack;
  const occupied = new Set(containers.map(({ stack, tier }) => position(stack, tier)));
  if (occupied.size !== containers.length) throw new TypeError("Container positions must be unique");
  for (const { id, stack, tier, to } of containers) {
    if (!destinations.has(to)) throw new TypeError(`Container ${id} must name an exact supplied discharge port`);
    if (tier > 1 && !occupied.has(position(stack, tier - 1))) {
      throw new TypeError(`Container ${id} sits above an empty slot in stack ${stack}`);
    }
  }
  return { ...presentationText(input), stacks, tiersHigh, ports, containers };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutContainerDischargeBay(parameters, measureText, options, localize);
  return { body: React.createElement(ContainerDischargeBayBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
