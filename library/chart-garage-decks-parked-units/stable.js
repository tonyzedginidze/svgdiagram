import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { GarageBody, layoutGarage } from "./chart-garage-decks-parked-units.jsx";

export const id = "chart-garage-decks-parked-units";

const LIMITS = Object.freeze({ groups: { min: 2, max: 4 }, name: 24, capacity: { min: 3, max: 12 }, unit: 16 });

export const systemInstruction = `Show how much of each group's whole-unit capacity is in use as a multi-storey parking garage in cutaway: one open concrete deck per group, stacked with columns and ramps, each deck painted with as many bays as the group's capacity and a car parked in one bay per unit in use, filling from the ramp, so empty bays show what is left; each deck carries a readout of its count in use against its capacity. Use for whole units in use against a fixed capacity per pool: reserved cloud instances running per region, software licence seats assigned per team, desks booked per office floor, hotel rooms or clinic slots taken per site.
Give unit, the plural noun the bays count (1 to ${LIMITS.unit} characters, such as instances or seats), and groups, ${LIMITS.groups.min} to ${LIMITS.groups.max} decks in the request's order, drawn from the top deck down, each with a distinct name (1 to ${LIMITS.name} characters), capacity, the supplied whole number of units the group holds, from ${LIMITS.capacity.min} to ${LIMITS.capacity.max}, and activeCount, the supplied whole number of those units in use, from 0 up to its capacity. Use only supplied counts; never invent, round or rescale them.
${presentationInstruction("that names the capacity in use")}`;

const groupProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name, description: "Deck name." },
  capacity: { type: "integer", minimum: LIMITS.capacity.min, maximum: LIMITS.capacity.max, description: "Supplied whole number of units the group holds, one bay each." },
  activeCount: { type: "integer", minimum: 0, maximum: LIMITS.capacity.max, description: "Supplied whole number of the group's units in use, one parked car each, at most its capacity." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun the bays count." },
    groups: {
      type: "array", minItems: LIMITS.groups.min, maxItems: LIMITS.groups.max, description: "Decks in the request's order, top deck first.",
      items: { type: "object", additionalProperties: false, properties: groupProperties, required: ["name", "capacity", "activeCount"] },
    },
  },
  required: ["unit", "groups"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Car color", optional: true },
};

function wholeNumber(value, field, { min, max }) {
  if (!Number.isInteger(value) || value < min || value > max) throw new TypeError(`${field} must be a whole number from ${min} to ${max}`);
  return value;
}

function validGroup(group, index) {
  const path = `groups[${index}]`;
  requireKnownFields(requireObject(group, path), path, groupProperties);
  const capacity = wholeNumber(group.capacity, `${path}.capacity`, LIMITS.capacity);
  return {
    name: requiredText(group.name, `${path}.name`, { max: LIMITS.name }),
    capacity,
    activeCount: wholeNumber(group.activeCount, `${path}.activeCount`, { min: 0, max: capacity }),
  };
}

export function validate(value) {
  requireKnownFields(requireObject(value, "parameters"), "parameters", responseSchema.properties);
  const unit = requiredText(value.unit, "unit", { max: LIMITS.unit });
  const groups = requireList(value.groups, "groups", { ...LIMITS.groups, noun: "groups" }).map(validGroup);
  requireDistinctText(groups.map((group) => group.name), "group names");
  return { ...presentationText(value), unit, groups };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutGarage(parameters, measureText, options);
  return { body: React.createElement(GarageBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
