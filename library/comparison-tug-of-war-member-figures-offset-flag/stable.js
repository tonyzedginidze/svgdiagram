import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText, requireKnownFields,
  requireList, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { TugOfWarBody, layoutTugOfWar } from "./comparison-tug-of-war-member-figures-offset-flag.jsx";

export const id = "comparison-tug-of-war-member-figures-offset-flag";

const LIMITS = Object.freeze({ name: 22, description: 34, members: [2, 12], perSide: 6, label: 16 });

const sideProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};
const memberProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  group: { type: "string", minLength: 1, maxLength: LIMITS.name },
};

export const systemInstruction = `Show two opposing positions as a tug of war: every supplied supporter is one figure pulling on its side of the rope, named beneath it, and a flag on the rope stands one mark from the centre for every supporter one side has more than the other. Suits stakeholders for and against a decision, teams backing two options, voters, or competing priorities and their owners.
Give exactly two sides, the left one first, each with a name of 1–${LIMITS.name} characters naming the position (such as Rebuild now) and, optionally, a description of 1–${LIMITS.description} characters; give a description on both sides or on neither. Give ${LIMITS.members[0]} to ${LIMITS.members[1]} members, the supporters, each with a label of 1–${LIMITS.label} characters naming a person, role or team and group, the exact name of the side it pulls for; each side has 1 to ${LIMITS.perSide} members. Supporters and their sides come only from the request: never invent a supporter, move one to the other side, or balance the sides. The diagram counts the members itself and claims nothing about who wins. ${presentationInstruction("that names what the two sides disagree on")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    sides: { type: "array", minItems: 2, maxItems: 2, items: { type: "object", additionalProperties: false, properties: sideProperties, required: ["name"] } },
    members: { type: "array", minItems: LIMITS.members[0], maxItems: LIMITS.members[1], items: { type: "object", additionalProperties: false, properties: memberProperties, required: ["label", "group"] } },
  },
  required: ["sides", "members"],
};

export const options = {
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const sides = requireList(value.sides, "sides", { min: 2, max: 2, noun: "sides" }).map((side, index) => {
    const field = `sides[${index}]`;
    requireKnownFields(side, field, sideProperties);
    const description = optionalText(side.description, `${field}.description`, { max: LIMITS.description });
    return { name: requiredText(side.name, `${field}.name`, { max: LIMITS.name }), ...(description !== undefined && { description }) };
  });
  requireDistinctText(sides.map((side) => side.name), "side names");
  requireAllOrNone(sides, "description", "Give a description on both sides or on neither");
  const members = requireList(value.members, "members", { min: LIMITS.members[0], max: LIMITS.members[1], noun: "members" }).map((member, index) => {
    const field = `members[${index}]`;
    requireKnownFields(member, field, memberProperties);
    const group = requiredExactText(member.group, `${field}.group`, { max: LIMITS.name });
    if (!sides.some((side) => side.name === group)) throw new TypeError(`${field}.group must be the exact name of one of the two sides`);
    return { label: requiredText(member.label, `${field}.label`, { max: LIMITS.label }), group };
  });
  for (const side of sides) {
    const held = members.filter((member) => member.group === side.name).length;
    if (held < 1 || held > LIMITS.perSide) throw new TypeError(`Side ${side.name} has ${held} members; each side of the rope holds 1 to ${LIMITS.perSide}`);
  }
  return { ...presentationText(value), sides, members };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTugOfWar(parameters, measureText, options, localize);
  return {
    body: React.createElement(TugOfWarBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
