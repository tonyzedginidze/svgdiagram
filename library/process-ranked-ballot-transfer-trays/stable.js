import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredExactText, requiredNumber,
} from "svgdiagram-ai/kit";
import { RankedBallotTransferTraysBody, firstChoiceTallies, layoutRankedBallotTransferTrays } from "./process-ranked-ballot-transfer-trays.jsx";

export const id = "process-ranked-ballot-transfer-trays";
const MAX_BALLOTS = 48;
export const systemInstruction = `Give exactly three named candidates and 3 to 15 ballot types in a ranked-choice tally with at most 48 ballots total. Every ballot type has a positive whole count and a ranking of 1 to 3 exact distinct candidate names in preference order. Give each distinct ranking only once. The first tally must have no candidate above half of all ballots and exactly one candidate with the lowest tally. Their ballots transfer to the next ranked continuing candidate or exhaust if no one remains ranked. A final majority requires more than half the continuing ballots. Do not infer preferences, break a tie, or include unstated votes. ${presentationInstruction("that names the ranked decision")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    candidates: {
      "type": "array",
      "minItems": 3,
      "maxItems": 3,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 19
          }
        },
        "required": [
          "name"
        ]
      }
    },
    ballots: {
      "type": "array",
      "description": "The supplied groups of recorded ballot papers. Preserve incomplete rankings. A named candidate can have zero ballots.",
      "minItems": 3,
      "maxItems": 15,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "ranking": {
            "type": "array",
            "description": "Only the candidate names actually ranked on these papers in their stated preference order. A single name is a complete supplied ranking.",
            "minItems": 1,
            "maxItems": 3,
            "items": {
              "type": "string",
              "minLength": 1,
              "maxLength": 19
            }
          },
          "count": {
            "type": "integer",
            "description": "The exact supplied number of ballot papers with this ranking.",
            "minimum": 1,
            "maximum": MAX_BALLOTS / 2
          }
        },
        "required": [
          "ranking",
          "count"
        ]
      }
    },
  },
  required: ["candidates","ballots"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const candidateFields = fields.candidates.items.properties;
  const candidates = requireList(input.candidates, "candidates", { min: fields.candidates.minItems, max: fields.candidates.maxItems }).map((entry, index) => {
    const field = "candidates[" + index + "]";
    requireKnownFields(entry, field, candidateFields);
    return { name: requiredExactText(entry.name, field + ".name", { max: candidateFields.name.maxLength }) };
  });
  const names = candidates.map(({ name }) => name);
  requireDistinctText(names, "candidate names");
  const ballotFields = fields.ballots.items.properties;
  const ballots = requireList(input.ballots, "ballots", { min: fields.ballots.minItems, max: fields.ballots.maxItems }).map((entry, index) => {
    const field = "ballots[" + index + "]";
    requireKnownFields(entry, field, ballotFields);
    const ranking = requireList(entry.ranking, field + ".ranking", { min: ballotFields.ranking.minItems, max: ballotFields.ranking.maxItems })
      .map((name, i) => requiredExactText(name, field + ".ranking[" + i + "]", { max: ballotFields.ranking.items.maxLength }));
    if (new Set(ranking).size !== ranking.length || ranking.some((name) => !names.includes(name))) throw new TypeError(field + ".ranking must list distinct exact candidate names");
    const count = requiredNumber(entry.count, field + ".count", { min: ballotFields.count.minimum, max: ballotFields.count.maximum, integer: true });
    return { ranking, count };
  });
  if (new Set(ballots.map(({ ranking }) => JSON.stringify(ranking))).size !== ballots.length) throw new TypeError("Give each distinct ranking in a single ballot record");
  const total = ballots.reduce((sum, { count }) => sum + count, 0);
  if (total > MAX_BALLOTS) throw new TypeError("The tally covers up to 48 ballots");
  const tallies = firstChoiceTallies(names, ballots);
  if (Math.max(...tallies) > total / 2) throw new TypeError("The first round already has a majority");
  const lowest = Math.min(...tallies);
  if (tallies.filter((count) => count === lowest).length !== 1) throw new TypeError("The first round must have a unique lowest tally");
  return { ...presentationText(input), candidates, ballots };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRankedBallotTransferTrays(parameters, measureText, options, localize);
  return { body: React.createElement(RankedBallotTransferTraysBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
