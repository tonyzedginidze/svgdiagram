import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./procurement-tender-weight-regions.jsx";

export const id = "procurement-tender-weight-regions";
const criteriaFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 20},
  weight: {"type": "integer", "minimum": 0, "maximum": 100},
};
const candidatesFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 22},
};
const ratingsFields = {
  from: {"type": "string", "minLength": 1, "maxLength": 22},
  to: {"type": "string", "minLength": 1, "maxLength": 20},
  value: {"type": "number", "minimum": 0, "maximum": 100},
};
export const systemInstruction = `Partition all possible three-criterion weightings into regions where each bid earns the highest weighted score. The review marker locates the supplied weighting, and the scorecard reconciles the result. Supply exactly three criteria whose integer weights sum to 100, two to five competing bids and a complete 0–100 score panel. Higher is better on all criteria. Regions share a boundary at ties; equal scores at the review point remain visible. Preserve supplied values and labels. ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    criteria: { type: "array", minItems: 3, maxItems: 3, items: { type: "object", additionalProperties: false, properties: criteriaFields, required: Object.keys(criteriaFields) } },
    candidates: { type: "array", minItems: 2, maxItems: 5, items: { type: "object", additionalProperties: false, properties: candidatesFields, required: Object.keys(candidatesFields) } },
    ratings: { type: "array", minItems: 6, maxItems: 15, items: { type: "object", additionalProperties: false, properties: ratingsFields, required: Object.keys(ratingsFields) } },
  },
  required: ["criteria", "candidates", "ratings"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const criteria = requireList(input.criteria, "criteria", { min: 3, max: 3, noun: "criteria" }).map((item, i) => {
    const field = `criteria[${i}]`;
    requireKnownFields(item, field, criteriaFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 20 }),
      weight: requiredNumber(item.weight, field + ".weight", { min: 0, max: 100, integer: true }),
    };
  });
  requireDistinctText(criteria.map(item => item.label), "criteria labels");
  const candidates = requireList(input.candidates, "candidates", { min: 2, max: 5, noun: "candidates" }).map((item, i) => {
    const field = `candidates[${i}]`;
    requireKnownFields(item, field, candidatesFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 22 }),
    };
  });
  requireDistinctText(candidates.map(item => item.label), "candidates labels");
  const ratings = requireList(input.ratings, "ratings", { min: 6, max: 15, noun: "ratings" }).map((item, i) => {
    const field = `ratings[${i}]`;
    requireKnownFields(item, field, ratingsFields);
    return {
      from: requiredText(item.from, field + ".from", { max: 22 }),
      to: requiredText(item.to, field + ".to", { max: 20 }),
      value: requiredNumber(item.value, field + ".value", { min: 0, max: 100 }),
    };
  });

  if(criteria.reduce((n,c)=>n+c.weight,0)!==100||ratings.length!==candidates.length*3) throw new TypeError("weights must total 100 and the rating panel must be complete");
  const profiles=new Set();
  for(const c of candidates){const score=criteria.map(k=>ratings.filter(r=>r.from===c.label&&r.to===k.label));
    if(score.some(a=>a.length!==1)) throw new TypeError("each bid needs one score on every criterion");
    const key=JSON.stringify(score.map(a=>a[0].value));if(profiles.has(key))throw new TypeError("identical bid profiles have no distinct dominance region");profiles.add(key);}

  return { ...presentationText(input), criteria, candidates, ratings };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(parameters, measureText, options, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
