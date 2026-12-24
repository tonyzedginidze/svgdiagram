import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList, requireObject, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { InviteTerracesBody, layoutInviteTerraces } from "./chart-viral-invite-terraces.jsx";

export const id = "chart-viral-invite-terraces";

// The seed holds at most cubes.seed cubes and each generation at most cubes.invites tiles, so a terrace stays under
// sixteen columns.
const LIMITS = Object.freeze({ rounds: [2, 5], unit: 16, markValue: 1e9, cubes: { seed: 48, invites: 64 } });

export const systemInstruction = `Show an invitation or referral loop generation by generation, as projected terraces stepping down toward the viewer: the seed users stand as unit cubes on the highest terrace, and each later generation's terrace is laid with one tile per unit of invites sent to it, with a raised cube on every tile that was accepted. Use it for users inviting users after a launch, customers referring customers, members recruiting members, or a shared document spreading to new editors.
Give unit, the plural noun of who is counted (such as users or members), 1 to ${LIMITS.unit} characters. Give markValue, the whole number of people one cube or tile stands for (1 when each is one person). Give total, the supplied whole number of seed users who started the loop.
Give ${LIMITS.rounds[0]} to ${LIMITS.rounds[1]} rounds, the invitation generations in order after the seed. Each has inviteCount, the supplied whole number of invites sent to that generation, and value, the supplied whole number who accepted and joined, at most inviteCount.
total, every inviteCount and every value are multiples of markValue; total divided by markValue is at most ${LIMITS.cubes.seed}, every inviteCount divided by markValue at most ${LIMITS.cubes.invites}, and every value is at least markValue. The growth factor k and acceptance shares are derived from the counts. Never invent, estimate, round or rescale counts.
${presentationInstruction("that names the loop and how it grew or faded")}`;

const roundProperties = {
  value: { type: "integer", minimum: 1, description: "Supplied whole number who accepted and joined in this generation, a multiple of markValue." },
  inviteCount: { type: "integer", minimum: 1, description: "Supplied whole number of invites sent to this generation, a multiple of markValue." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun for who is counted, such as users." },
    markValue: { type: "integer", minimum: 1, maximum: LIMITS.markValue, description: "People one cube or tile stands for; it divides every count." },
    total: { type: "integer", minimum: 1, description: "Supplied whole number of seed users, a multiple of markValue." },
    rounds: {
      type: "array", minItems: LIMITS.rounds[0], maxItems: LIMITS.rounds[1], description: "Invitation generations after the seed, in order.",
      items: { type: "object", additionalProperties: false, properties: roundProperties, required: ["value", "inviteCount"] },
    },
  },
  required: ["unit", "markValue", "total", "rounds"],
};

export const options = {
  accent: { type: "color", label: "Cube accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function wholeMarks(count, path, markValue, max) {
  if (count % markValue) throw new TypeError(`${path} ${count} is not a whole number of marks at ${markValue} each; choose a markValue that divides every count`);
  const marks = count / markValue;
  if (marks > max) throw new TypeError(`${path} gives ${marks} marks; choose a markValue that gives at most ${max}`);
  return marks;
}

function validRound(round, index, markValue) {
  const path = `rounds[${index}]`;
  requireObject(round, path);
  requireKnownFields(round, path, roundProperties);
  const inviteCount = requiredNumber(round.inviteCount, `${path}.inviteCount`, { min: 1, integer: true });
  const value = requiredNumber(round.value, `${path}.value`, { min: markValue, max: inviteCount, integer: true });
  wholeMarks(inviteCount, `${path}.inviteCount`, markValue, LIMITS.cubes.invites);
  wholeMarks(value, `${path}.value`, markValue, LIMITS.cubes.invites);
  return { value, inviteCount };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const markValue = requiredNumber(value.markValue, "markValue", { min: 1, max: LIMITS.markValue, integer: true });
  const total = requiredNumber(value.total, "total", { min: 1, integer: true });
  wholeMarks(total, "total", markValue, LIMITS.cubes.seed);
  const rounds = requireList(value.rounds, "rounds", { min: LIMITS.rounds[0], max: LIMITS.rounds[1], noun: "rounds" }).map((round, index) => validRound(round, index, markValue));
  return { ...presentationText(value), unit: requiredText(value.unit, "unit", { max: LIMITS.unit }), markValue, total, rounds };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutInviteTerraces(parameters, measureText, options, localize);
  return { body: React.createElement(InviteTerracesBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
