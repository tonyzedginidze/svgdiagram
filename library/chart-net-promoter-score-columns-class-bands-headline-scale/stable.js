import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredNumber,
  requiredText,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { NPS_CLASSES, NetPromoterBody, layoutNetPromoter } from "./chart-net-promoter-score-columns-class-bands-headline-scale.jsx";

export const id = "chart-net-promoter-score-columns-class-bands-headline-scale";

const SCORE_COUNT = 11;
const LIMITS = Object.freeze({ label: 28, question: 80, unit: 16, classLabel: 16, count: Number.MAX_SAFE_INTEGER });
const CLASS_LABEL_FIELDS = NPS_CLASSES.map(({ field }) => field);

export const systemInstruction = `Show a Net Promoter Score survey: eleven columns with the exact number of responses for each score from 0 to 10, grouped into detractors (0–6), passives (7–8) and promoters (9–10), with the score derived as the promoter share minus the detractor share, from -100 to 100. Use it for customer NPS, employee eNPS, post-support or post-purchase surveys. Give label (1–${LIMITS.label} characters) naming the score, such as "Net Promoter Score" or "eNPS"; optional question (1–${LIMITS.question}) quoting the survey question asked; optional unit (1–${LIMITS.unit}) naming what is counted, in the plural, such as "responses" or "employees"; then responses, exactly ${SCORE_COUNT} integers from zero: the count for score 0 first and score 10 last. Preserve every supplied count, including zeros; never invent, estimate, smooth or rescale counts, and never supply percentages or an NPS in place of counts. If the request supplies only class totals or an average, it cannot be drawn exactly: use only counts that are given. Give classLabels only to translate the three class names into the request's language: it contains detractorsLabel, passivesLabel and promotersLabel (1–${LIMITS.classLabel} each, distinct). Omit classLabels for English. Never invent numbers, amounts, percentages or dates. ${presentationInstruction("that names the surveyed group")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    label: { type: "string", minLength: 1, maxLength: LIMITS.label },
    question: { type: "string", minLength: 1, maxLength: LIMITS.question },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    responses: { type: "array", minItems: SCORE_COUNT, maxItems: SCORE_COUNT, items: { type: "integer", minimum: 0, maximum: LIMITS.count } },
    classLabels: { type: "object", additionalProperties: false, properties: Object.fromEntries(CLASS_LABEL_FIELDS.map((field) => [field, { type: "string", minLength: 1, maxLength: LIMITS.classLabel }])), required: CLASS_LABEL_FIELDS },
  },
  required: ["label", "responses"],
  additionalProperties: false,
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((name) => [name, DESIGN_STYLE_OPTIONS[name]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const label = requiredText(value.label, "label", { max: LIMITS.label });
  const question = optionalText(value.question, "question", { max: LIMITS.question });
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  requireList(value.responses, "responses", { min: SCORE_COUNT, max: SCORE_COUNT, noun: "score counts" });
  const responses = value.responses.map((count, score) => requiredNumber(count, `responses[${score}]`, { min: 0, max: LIMITS.count, integer: true }));
  if (!Number.isSafeInteger(sumAmounts(responses))) throw new TypeError("responses must total a safe integer");
  if (sumAmounts(responses) === 0) throw new TypeError("responses must include at least one response; a score needs a denominator");
  let classLabels;
  if (value.classLabels !== undefined) {
    requireKnownFields(value.classLabels, "classLabels", responseSchema.properties.classLabels.properties);
    classLabels = Object.fromEntries(CLASS_LABEL_FIELDS.map(field => [field, requiredText(value.classLabels[field], `classLabels.${field}`, { max: LIMITS.classLabel })]));
    requireDistinctText(Object.values(classLabels), "classLabels");
  }
  return {
    ...presentationText(value),
    label,
    ...(question !== undefined && { question }),
    ...(unit !== undefined && { unit }),
    responses,
    ...(classLabels !== undefined && { classLabels }),
  };
}

export function render({ title, subtext, ...survey }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutNetPromoter(survey, measureText, options, localize);
  return { body: React.createElement(NetPromoterBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
