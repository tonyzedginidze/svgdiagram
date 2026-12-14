import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredExactText,
  requiredText,
} from "svgdiagram-ai/kit";
import { KnockoutBracketBody, bracketRounds, layoutKnockoutBracket } from "./chart-knockout-bracket.jsx";

export const id = "chart-knockout-bracket";

const LIMITS = Object.freeze({
  sizes: [8, 16],
  name: 28,
  score: 8,
  roundLabel: 24,
  championLabel: 24,
});

const entrantProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name, description: "The entrant's exact, unique name." },
};

const scoreProperties = {
  winnerScore: { type: "string", minLength: 1, maxLength: LIMITS.score, description: "The winner's supplied result in this match, as written, such as 412 or 3.2M." },
  loserScore: { type: "string", minLength: 1, maxLength: LIMITS.score, description: "The other entrant's supplied result in this match, as written." },
};

const matchProperties = {
  winner: { type: "string", minLength: 1, maxLength: LIMITS.name, description: "Exact name of the entrant who won this match, one of its two entrants." },
  matchScores: {
    type: "object",
    additionalProperties: false,
    description: "The two supplied scores. Include this object in every match if all scores are known.",
    properties: scoreProperties,
    required: ["winnerScore", "loserScore"],
  },
};

export const systemInstruction =
  "Show a single-elimination bracket of 8 or 16 entrants as two mirrored halves that meet at a central final above a champion: " +
  "each entrant's run is drawn toward the centre, thickening with every match it wins, eliminated runs stop at the match they lost, " +
  "and the champion's run is highlighted from its first slot to the champion card. Suits product or feature playoffs, sales-region " +
  "contests, pitch competitions, idea challenges, vendor shortlists and tournaments. " +
  `Give exactly 8 or 16 entrants in slot order, each with a unique name (1–${LIMITS.name} characters): the first half fills the left ` +
  "side from top to bottom, the second half the right side, and neighbouring entrants (1st and 2nd, 3rd and 4th, and so on) meet in the first round. " +
  "Give matches, one fewer than the entrants, round by round in slot order: first every first-round match from the top-left pair down " +
  "the left side and then down the right side, then every match of the next round in the same order, and the final last. Each match " +
  "names its winner exactly as that entrant is named, and the winner must be one of the two entrants who reach that match. " +
  `When the request supplies both scores for every match, give matchScores in every match. Copy each score as a string of 1–${LIMITS.score} characters. ` +
  'For a supplied result Oak 22, Pine 19, output {"winner":"Oak","matchScores":{"winnerScore":"22","loserScore":"19"}}. ' +
  "If any match has an unknown score, omit matchScores from every match. " +
  "Never invent results, scores or winners the request does not supply. " +
  `Give roundLabels, one heading per round from the first round to the final (3 for 8 entrants, 4 for 16, 1–${LIMITS.roundLabel} characters each), ` +
  `such as Round of 16, Quarterfinals, Semifinals and Final, and a championLabel (1–${LIMITS.championLabel} characters) naming the overall winner's title. ` +
  presentationInstruction("that names the contest");

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    entrants: {
      type: "array",
      minItems: LIMITS.sizes[0],
      maxItems: LIMITS.sizes[1],
      description: "Exactly 8 or 16 entrants in slot order: the first half down the left side, the second half down the right side.",
      items: { type: "object", additionalProperties: false, properties: entrantProperties, required: ["name"] },
    },
    matches: {
      type: "array",
      minItems: LIMITS.sizes[0] - 1,
      maxItems: LIMITS.sizes[1] - 1,
      description: "One fewer than the entrants: every match round by round in slot order, the final last.",
      items: { type: "object", additionalProperties: false, properties: matchProperties, required: ["winner"] },
    },
    roundLabels: {
      type: "array",
      minItems: 3,
      maxItems: 4,
      description: "One heading per round from the first round to the final: 3 for 8 entrants, 4 for 16.",
      items: { type: "string", minLength: 1, maxLength: LIMITS.roundLabel },
    },
    championLabel: { type: "string", minLength: 1, maxLength: LIMITS.championLabel, description: "Heading naming the overall winner's title, such as Champion." },
  },
  required: ["entrants", "matches", "roundLabels", "championLabel"],
};

export const options = {
  accent: { type: "color", label: "Champion path", optional: true },
};

function validEntrant(entrant, index) {
  const field = `entrants[${index}]`;
  requireObject(entrant, field);
  requireKnownFields(entrant, field, entrantProperties);
  return { name: requiredExactText(entrant.name, `${field}.name`, { max: LIMITS.name }) };
}

function validMatch(match, index) {
  const field = `matches[${index}]`;
  requireObject(match, field);
  requireKnownFields(match, field, matchProperties);
  const result = { winner: requiredExactText(match.winner, `${field}.winner`, { max: LIMITS.name }) };
  if (match.matchScores !== undefined) {
    const scores = `${field}.matchScores`;
    requireObject(match.matchScores, scores);
    requireKnownFields(match.matchScores, scores, scoreProperties);
    result.matchScores = {
      winnerScore: requiredText(match.matchScores.winnerScore, `${scores}.winnerScore`, { max: LIMITS.score }),
      loserScore: requiredText(match.matchScores.loserScore, `${scores}.loserScore`, { max: LIMITS.score }),
    };
  }
  return result;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const entrants = requireList(value.entrants, "entrants", { min: LIMITS.sizes[0], max: LIMITS.sizes[1], noun: "entrants" }).map(validEntrant);
  if (!LIMITS.sizes.includes(entrants.length)) throw new TypeError(`entrants must list exactly 8 or 16 entrants, not ${entrants.length}`);
  requireDistinctText(entrants.map((entrant) => entrant.name), "Entrant names");

  const roundCount = Math.log2(entrants.length);
  const matches = requireList(value.matches, "matches", { min: entrants.length - 1, max: entrants.length - 1, noun: "matches" }).map(validMatch);
  const scored = matches.filter((match) => match.matchScores !== undefined).length;
  if (scored && scored !== matches.length) throw new TypeError("matches must give scores for every match or for none");
  bracketRounds(entrants, matches);

  const roundLabels = requireList(value.roundLabels, "roundLabels", { min: roundCount, max: roundCount, noun: "round labels" })
    .map((label, index) => requiredText(label, `roundLabels[${index}]`, { max: LIMITS.roundLabel }));
  requireDistinctText(roundLabels, "Round labels");

  return {
    ...presentationText(value),
    entrants,
    matches,
    roundLabels,
    championLabel: requiredText(value.championLabel, "championLabel", { max: LIMITS.championLabel }),
  };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutKnockoutBracket(parameters, measureText);
  return {
    body: React.createElement(KnockoutBracketBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
