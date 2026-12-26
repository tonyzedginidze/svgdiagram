import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, englishLabels, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { FerrisWheelBody, layoutFerrisWheel } from "./cycle-ferris-wheel-rotation-schedule.jsx";

export const id = "cycle-ferris-wheel-rotation-schedule";

const KINDS = Object.freeze(["available", "away"]);
const LIMITS = Object.freeze({ members: { min: 6, max: 12 }, name: 18, duration: 999, unit: 12, label: 16 });

export const systemInstruction = `Show a repeating rotation of ${LIMITS.members.min} to ${LIMITS.members.max} members taking turns as a Ferris wheel: one gondola per member in rotation order, the member whose turn it is now at the boarding deck and the next members coming up to it, with one gondola step labelled by the shift length. Use for on-call duty, support shifts, meeting facilitation, code review duty, chore or host rotations.
Give members in rotation order, each with a distinct name of 1 to ${LIMITS.name} characters (a person or team) and kind "available" or "away" as the request states; use "available" when the request says nothing about availability. Give currentMember as the exact name of the member whose turn it is now. Give duration as the supplied length of one turn (a positive number, at most ${LIMITS.duration}) and durationUnit as its unit of 1 to ${LIMITS.unit} characters, written as it reads after that number (week, days, sprint). Never invent members, availability or shift lengths.
Give currentLabel (1 to ${LIMITS.label} characters) captioning the current turn, such as On call now, and availableLabel and awayLabel (1 to ${LIMITS.label} characters each) naming the two kinds in the key, in the request's language.
${presentationInstruction("that names the rotation")}`;

const memberProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  kind: { type: "string", enum: KINDS },
};
const label = { type: "string", minLength: 1, maxLength: LIMITS.label };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    members: { type: "array", minItems: LIMITS.members.min, maxItems: LIMITS.members.max, items: { type: "object", additionalProperties: false, properties: memberProperties, required: ["name", "kind"] } },
    currentMember: { type: "string", minLength: 1, maxLength: LIMITS.name },
    duration: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.duration },
    durationUnit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    currentLabel: label,
    availableLabel: label,
    awayLabel: label,
  },
  required: ["members", "currentMember", "duration", "durationUnit", "currentLabel", "availableLabel", "awayLabel"],
};

export const options = Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validMember(member, index) {
  const path = `members[${index}]`;
  requireObject(member, path);
  requireKnownFields(member, path, memberProperties);
  return { name: requiredExactText(member.name, `${path}.name`, { max: LIMITS.name }), kind: requireChoice(member.kind, `${path}.kind`, KINDS) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const members = requireList(value.members, "members", { ...LIMITS.members, noun: "members" }).map(validMember);
  requireDistinctText(members.map((member) => member.name), "member names");
  const currentMember = requiredExactText(value.currentMember, "currentMember", { max: LIMITS.name });
  if (!members.some((member) => member.name === currentMember)) throw new TypeError("currentMember must be the exact name of one of the members");
  const duration = requiredNumber(value.duration, "duration", { min: 0, max: LIMITS.duration });
  if (!(duration > 0)) throw new TypeError("duration must be greater than 0");
  return {
    ...presentationText(value),
    members,
    currentMember,
    duration,
    durationUnit: requiredText(value.durationUnit, "durationUnit", { max: LIMITS.unit }),
    currentLabel: requiredText(value.currentLabel, "currentLabel", { max: LIMITS.label }),
    availableLabel: requiredText(value.availableLabel, "availableLabel", { max: LIMITS.label }),
    awayLabel: requiredText(value.awayLabel, "awayLabel", { max: LIMITS.label }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFerrisWheel(parameters, measureText, options, localize);
  return { body: React.createElement(FerrisWheelBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
