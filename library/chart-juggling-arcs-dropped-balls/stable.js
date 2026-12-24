import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { JugglingArcsBody, layoutJugglingArcs } from "./chart-juggling-arcs-dropped-balls.jsx";

export const id = "chart-juggling-arcs-dropped-balls";

const LIMITS = Object.freeze({ groups: [3, 5], slots: 10, dropped: 5, name: 24, unit: 20, sizeUnit: 16, size: 9999 });

export const systemInstruction = `Show work in progress against a limit for several people or teams as juggling: each group throws an arc of balls, one ball per item it has in progress, its area showing the item's size; the arc's safe stretch holds as many balls as the group's limit, balls past it sit on a marked over-limit stretch, and each item the group dropped lies on the floor below. Use it for teams' tickets against WIP limits with missed items, account managers' open deals against a safe load with lost deals, project leads' active projects against capacity with late ones, or support agents' open cases with dropped escalations.
Give unit, the singular noun for one item, 1 to ${LIMITS.unit} characters, such as work item, deal or project, and sizeUnit, the unit every item size is given in, 1 to ${LIMITS.sizeUnit} characters, such as points, days or k EUR.
Give ${LIMITS.groups[0]} to ${LIMITS.groups[1]} groups in the supplied order, each with a distinct name of 1 to ${LIMITS.name} characters; capacity, its supplied limit, a whole number of 1 to ${LIMITS.slots}; active, the sizes of the items it has in progress in the order they were started, 0 to ${LIMITS.slots} positive numbers up to ${LIMITS.size}, where items past the limit are the latest started; and dropped, the sizes of the items it dropped or missed, 0 to ${LIMITS.dropped} positive numbers up to ${LIMITS.size}. Give an empty list when a group has none.
Use only supplied numbers; never invent, estimate, round or rescale counts, limits or sizes.
${presentationInstruction("that names the groups and what they are juggling")}`;

const groupProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  capacity: { type: "integer", minimum: 1, maximum: LIMITS.slots, description: "Supplied limit: how many items the group can safely keep in progress." },
  active: {
    type: "array", minItems: 0, maxItems: LIMITS.slots, description: "Sizes of the items in progress, in the order they were started; one ball each.",
    items: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.size },
  },
  dropped: {
    type: "array", minItems: 0, maxItems: LIMITS.dropped, description: "Sizes of the items dropped or missed; one ball each on the floor.",
    items: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.size },
  },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Singular noun for one item, such as work item." },
    sizeUnit: { type: "string", minLength: 1, maxLength: LIMITS.sizeUnit, description: "Unit of every item size, such as points." },
    groups: {
      type: "array", minItems: LIMITS.groups[0], maxItems: LIMITS.groups[1], description: "People or teams in the supplied order.",
      items: { type: "object", additionalProperties: false, properties: groupProperties, required: ["name", "capacity", "active", "dropped"] },
    },
  },
  required: ["unit", "sizeUnit", "groups"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validSizes(value, path, max) {
  return requireList(value, path, { min: 0, max, noun: "sizes" }).map((size, index) => {
    const checked = requiredNumber(size, `${path}[${index}]`, { min: 0, max: LIMITS.size });
    if (checked <= 0) throw new TypeError(`${path}[${index}] must be a positive size`);
    return checked;
  });
}

function validGroup(group, index) {
  const path = `groups[${index}]`;
  requireObject(group, path);
  requireKnownFields(group, path, groupProperties);
  return {
    name: requiredText(group.name, `${path}.name`, { max: LIMITS.name }),
    capacity: requiredNumber(group.capacity, `${path}.capacity`, { min: 1, max: LIMITS.slots, integer: true }),
    active: validSizes(group.active, `${path}.active`, LIMITS.slots),
    dropped: validSizes(group.dropped, `${path}.dropped`, LIMITS.dropped),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const unit = requiredText(value.unit, "unit", { max: LIMITS.unit });
  const sizeUnit = requiredText(value.sizeUnit, "sizeUnit", { max: LIMITS.sizeUnit });
  const groups = requireList(value.groups, "groups", { min: LIMITS.groups[0], max: LIMITS.groups[1], noun: "groups" }).map(validGroup);
  requireDistinctText(groups.map((group) => group.name), "groups names");
  if (!groups.some((group) => group.active.length || group.dropped.length)) throw new TypeError("groups hold no items: give at least one active or dropped size");
  return { ...presentationText(value), unit, sizeUnit, groups };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutJugglingArcs(parameters, measureText, options, localize);
  return { body: React.createElement(JugglingArcsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
