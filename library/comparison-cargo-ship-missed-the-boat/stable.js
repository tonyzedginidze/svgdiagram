import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { CargoShipBody, layoutCargoShip } from "./comparison-cargo-ship-missed-the-boat.jsx";

export const id = "comparison-cargo-ship-missed-the-boat";

const LIMITS = Object.freeze({ min: 2, max: 5, label: 18, stateLabel: 22, shipped: 24, missed: 12 });

export const systemInstruction = `Show who missed the boat: a cargo ship pulling away from the quay with one container per item that made it aboard, colored by group, and one container per item left behind standing on the quay, with a key counting each group on board and left behind. Use for what made a cut-off and what missed it: features in a release against those that slipped, orders shipped before a deadline against those left over, applications accepted in a round against those deferred.
Give groups, ${LIMITS.min} to ${LIMITS.max}, each with label (1 to ${LIMITS.label} characters), shipped, the supplied whole number of its items that made it, and missed, the supplied whole number left behind; at most ${LIMITS.shipped} shipped and ${LIMITS.missed} missed in all, at least one of each. Give shippedLabel and missedLabel, the names of the two states (1 to ${LIMITS.stateLabel} characters each, such as In the release and Missed the boat). Use only supplied counts; never invent or estimate them.
${presentationInstruction("that names the cut-off")}`;

const countSchema = (description) => ({ type: "integer", minimum: 0, maximum: LIMITS.shipped, description });

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    groups: {
      type: "array",
      minItems: LIMITS.min,
      maxItems: LIMITS.max,
      description: "Groups of items, each with how many made it and how many were left behind.",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          label: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Group name." },
          shipped: countSchema("Supplied whole number of the group's items that made it."),
          missed: { ...countSchema("Supplied whole number of the group's items left behind."), maximum: LIMITS.missed },
        },
        required: ["label", "shipped", "missed"],
      },
    },
    shippedLabel: { type: "string", minLength: 1, maxLength: LIMITS.stateLabel, description: "Name of the state of items that made it." },
    missedLabel: { type: "string", minLength: 1, maxLength: LIMITS.stateLabel, description: "Name of the state of items left behind." },
  },
  required: ["groups", "shippedLabel", "missedLabel"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const groups = requireList(value.groups, "groups", { min: LIMITS.min, max: LIMITS.max, noun: "groups" }).map((group, index) => {
    const field = `groups[${index}]`;
    requireKnownFields(requireObject(group, field), field, responseSchema.properties.groups.items.properties);
    return {
      label: requiredText(group.label, `${field}.label`, { max: LIMITS.label }),
      shipped: requiredNumber(group.shipped, `${field}.shipped`, { min: 0, max: LIMITS.shipped, integer: true }),
      missed: requiredNumber(group.missed, `${field}.missed`, { min: 0, max: LIMITS.missed, integer: true }),
    };
  });
  requireDistinctText(groups.map((group) => group.label), "groups labels");
  const shipped = groups.reduce((sum, group) => sum + group.shipped, 0), missed = groups.reduce((sum, group) => sum + group.missed, 0);
  if (shipped < 1 || shipped > LIMITS.shipped) throw new TypeError(`${shipped} items made it; give 1 to ${LIMITS.shipped} in all`);
  if (missed < 1 || missed > LIMITS.missed) throw new TypeError(`${missed} items were left behind; give 1 to ${LIMITS.missed} in all`);
  return {
    ...presentationText(value), groups,
    shippedLabel: requiredText(value.shippedLabel, "shippedLabel", { max: LIMITS.stateLabel }),
    missedLabel: requiredText(value.missedLabel, "missedLabel", { max: LIMITS.stateLabel }),
  };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutCargoShip(parameters, measureText, options);
  return { body: React.createElement(CargoShipBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
