import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { SCORE_MAX_LIMITS, ScorecardBody, layoutScorecard } from "./scorecard-table-rating-dots-total-chips.jsx";

export const id = "scorecard-table-rating-dots-total-chips";

export const systemInstruction = `Show two to eight candidates rated on two to five shared criteria in a compact table, using supplied whole-number scores on a scale of three to five.
Give candidateLabel, the heading of the candidate column, of at most 20 characters, naming what the candidates are in the request's own terms and language (such as Tool, Vendor, or Site). Give scoreMax, the highest score, as 3, 4, or 5, and criteria as distinct names of at most 20 characters. For each candidate give a distinct name of at most 28 characters, an optional description of at most 36 characters, and scores, exactly one whole number from zero to scoreMax per criterion in the same order. Higher scores must mean better performance on every criterion. Use only ratings and numbers supplied by the request; never invent ratings, amounts, percentages, or dates or silently convert another scale. Optional totals add criteria with equal weight. ${presentationInstruction("that names the scorecard")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    candidateLabel: { type: "string", maxLength: 20 },
    scoreMax: { type: "integer", minimum: SCORE_MAX_LIMITS.min, maximum: SCORE_MAX_LIMITS.max },
    criteria: { type: "array", minItems: 2, maxItems: 5, items: { type: "string", maxLength: 20 } },
    candidates: {
      type: "array",
      minItems: 2,
      maxItems: 8,
      items: {
        type: "object",
        properties: {
          name: { type: "string", maxLength: 28 },
          description: { type: "string", maxLength: 36 },
          scores: { type: "array", minItems: 2, maxItems: 5, items: { type: "integer", minimum: 0, maximum: SCORE_MAX_LIMITS.max } },
        },
        required: ["name", "scores"],
      },
    },
  },
  required: ["candidateLabel", "scoreMax", "criteria", "candidates"],
};

// A neutral table keeps ratings and total chips readable across supported treatments.
export const options = {
  ...Object.fromEntries(["cardShape", "borderWeight", "shadow", "typography", "spacing", "alignment", "finish"].map((name) => [name, DESIGN_STYLE_OPTIONS[name]])),
  accent: { type: "color", label: "Accent", optional: true },
  totals: { type: "boolean", label: "Total column", default: true },
};

function validScoreMax(scoreMax) {
  if (!Number.isInteger(scoreMax) || scoreMax < SCORE_MAX_LIMITS.min || scoreMax > SCORE_MAX_LIMITS.max) throw new TypeError(`scoreMax must be a whole number from ${SCORE_MAX_LIMITS.min} to ${SCORE_MAX_LIMITS.max}`);
  return scoreMax;
}

function validItem(item, index, criteriaCount, scoreMax) {
  const field = `candidates[${index}]`;
  requireObject(item, field);
  requireList(item.scores, `${field}.scores`, { min: criteriaCount, max: criteriaCount, noun: "scores, one per criterion" });
  const description = optionalText(item.description, `${field}.description`, { max: 36 });
  item.scores.forEach((score, scoreIndex) => {
    if (!Number.isInteger(score) || score < 0 || score > scoreMax) throw new TypeError(`${field}.scores[${scoreIndex}] must be a whole number from 0 to ${scoreMax}`);
  });
  return { name: requiredText(item.name, `${field}.name`, { max: 28 }), ...(description !== undefined && { description }), scores: [...item.scores] };
}

export function validate(value) {
  requireObject(value, "parameters");
  const scoreMax = validScoreMax(value.scoreMax);
  requireList(value.criteria, "criteria", { min: 2, max: 5, noun: "criteria" });
  const criteria = value.criteria.map((criterion, index) => requiredText(criterion, `criteria[${index}]`, { max: 20 }));
  requireList(value.candidates, "candidates", { min: 2, max: 8, noun: "candidates" });
  if (new Set(criteria).size !== criteria.length) throw new TypeError("criteria must have distinct names");
  const candidates = value.candidates.map((item, index) => validItem(item, index, criteria.length, scoreMax));
  if (new Set(candidates.map(({ name }) => name)).size !== candidates.length) throw new TypeError("candidates must have distinct names");
  return {
    ...presentationText(value),
    candidateLabel: requiredText(value.candidateLabel, "candidateLabel", { max: 20 }),
    scoreMax,
    criteria,
    candidates,
  };
}

export function render({ title, subtext, candidateLabel, scoreMax, criteria, candidates }, { measureText, options, label }) {
  const layout = layoutScorecard({ candidateLabel, criteria, scoreMax, candidates, totals: options.totals }, measureText, options, label);
  return {
    body: React.createElement(ScorecardBody, { candidates, scoreMax, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
