import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireList, requireObject, requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { MAX_RATING, ScorecardBody, layoutScorecard } from "./scorecard-column-cards-dot-ratings.jsx";

export const id = "scorecard-column-cards-dot-ratings";

const LIMITS = Object.freeze({ option: 24, criterion: 32, minCriteria: 3, maxCriteria: 6 });

export const systemInstruction = `Compare two or three options on three to six shared criteria using five-dot ratings, with an icon header for each option. This suits vendor, tool, candidate, or plan evaluations whose scores are supplied by the request.
Give each option a distinct name of at most 24 characters and an icon id of at most 64 characters. Give each criterion a distinct name of at most 32 characters and exactly one rating per option, in option order. Ratings are whole numbers from 1 to 5, with higher ratings always meaning better performance on that criterion. Use only ratings supplied by the request; never invent scores, amounts, percentages, or dates. Do not silently convert a different rating scale. Totals add all criteria with equal weight; do not imply a weighted result. ${presentationInstruction("that names the evaluation")}
Icons: use a fitting Tabler icon such as tabler:user, tabler:building, or tabler:cloud. For a named product, company, or technology use its thesvg-color logo, choosing its -light variant when available, such as thesvg-color:github-light or thesvg-color:postgresql.`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    options: {
      type: "array",
      minItems: 2,
      maxItems: 3,
      items: {
        type: "object",
        properties: { name: { type: "string", maxLength: LIMITS.option }, icon: { type: "string", maxLength: 64 } },
        required: ["name", "icon"],
      },
    },
    criteria: {
      type: "array",
      minItems: LIMITS.minCriteria,
      maxItems: LIMITS.maxCriteria,
      items: {
        type: "object",
        properties: {
          name: { type: "string", maxLength: LIMITS.criterion },
          ratings: { type: "array", minItems: 2, maxItems: 3, items: { type: "integer", minimum: 1, maximum: MAX_RATING } },
        },
        required: ["name", "ratings"],
      },
    },
  },
  required: ["options", "criteria"],
};

// Colors distinguish options; totals always use equal criterion weights.
export const options = {
  ...DESIGN_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
  totals: { type: "boolean", label: "Totals", default: true },
};

function validOption(option, index) {
  const field = `options[${index}]`;
  requireObject(option, field);
  return { name: requiredText(option.name, `${field}.name`, { max: LIMITS.option }), icon: requiredIcon(option.icon, `${field}.icon`) };
}

function validCriterion(criterion, index, optionCount) {
  const field = `criteria[${index}]`;
  requireObject(criterion, field);
  requireList(criterion.ratings, `${field}.ratings`, { min: optionCount, max: optionCount, noun: "ratings, one per option" });
  criterion.ratings.forEach((rating, ratingIndex) => {
    if (!Number.isInteger(rating) || rating < 1 || rating > MAX_RATING) throw new TypeError(`${field}.ratings[${ratingIndex}] must be a whole number from 1 to ${MAX_RATING}`);
  });
  return { name: requiredText(criterion.name, `${field}.name`, { max: LIMITS.criterion }), ratings: [...criterion.ratings] };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.options, "options", { min: 2, max: 3, noun: "options" });
  requireList(value.criteria, "criteria", { min: LIMITS.minCriteria, max: LIMITS.maxCriteria, noun: "criteria" });
  const cards = value.options.map(validOption);
  const criteria = value.criteria.map((criterion, index) => validCriterion(criterion, index, cards.length));
  if (new Set(cards.map(({ name }) => name)).size !== cards.length) throw new TypeError("options must have distinct names");
  if (new Set(criteria.map(({ name }) => name)).size !== criteria.length) throw new TypeError("criteria must have distinct names");
  return { ...presentationText(value), options: cards, criteria };
}

export function render({ title, subtext, options: cards, criteria }, { measureText, options }) {
  const totals = options.totals ? cards.map((_, index) => criteria.reduce((sum, criterion) => sum + criterion.ratings[index], 0)) : null;
  const layout = layoutScorecard({ cards, criteria, totals }, measureText, options);
  return {
    body: React.createElement(ScorecardBody, { cards, criteria, totals, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
