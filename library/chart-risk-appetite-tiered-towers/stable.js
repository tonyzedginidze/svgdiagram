import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { RiskTowersBody, layoutRiskTowers } from "./chart-risk-appetite-tiered-towers.jsx";

export const id = "chart-risk-appetite-tiered-towers";
const LIMITS = Object.freeze({ risks: { min: 3, max: 6 }, label: 22, exposureLabel: 32, prefix: 3, suffix: 12 });

export const systemInstruction = `Show the risk appetite framework for three to six risks on one shared exposure scale: each risk is a projected tower of three stacked tiers whose tops stand exactly at its appetite, tolerance and capacity limits, with a collar clamped at its current exposure, so the reader sees which risks sit within appetite, which have drifted into tolerance, and which approach or exceed capacity. Suits enterprise risk categories against a board's limits, credit or market risk limits by desk, operational and cyber loss limits, or treasury and liquidity limits. Give exposureLabel of 1–${LIMITS.exposureLabel} characters naming what every value measures, such as Potential annual loss. Give risks in the request's order, each with a distinct label of 1–${LIMITS.label} characters and four finite numbers of zero or more in that one measure: appetite, tolerance and capacity strictly increasing, and the current exposure, which may exceed capacity. Optional prefix of 1–${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1–${LIMITS.suffix} characters is the supplied common unit or magnitude. Never invent limits, exposures, numbers or units. ${presentationInstruction("that names the risks and limits")}`;

const riskProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  appetite: { type: "number", minimum: 0, description: "Upper limit of the risk the organization actively accepts." },
  tolerance: { type: "number", minimum: 0, description: "Upper limit of acceptable variation beyond appetite; greater than appetite." },
  capacity: { type: "number", minimum: 0, description: "Most risk the organization can bear; greater than tolerance." },
  exposure: { type: "number", minimum: 0, description: "Current exposure in the same measure; may exceed capacity." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    exposureLabel: { type: "string", minLength: 1, maxLength: LIMITS.exposureLabel },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    risks: {
      type: "array",
      minItems: LIMITS.risks.min,
      maxItems: LIMITS.risks.max,
      items: { type: "object", additionalProperties: false, properties: riskProperties, required: ["label", "appetite", "tolerance", "capacity", "exposure"] },
    },
  },
  required: ["exposureLabel", "risks"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function requireAmount(value, field) {
  if (!Number.isFinite(value) || value < 0) throw new TypeError(`${field} must be a finite number of zero or more`);
  return value;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const exposureLabel = requiredText(value.exposureLabel, "exposureLabel", { max: LIMITS.exposureLabel });
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const risks = requireList(value.risks, "risks", { ...LIMITS.risks, noun: "risks" }).map((risk, index) => {
    const field = `risks[${index}]`;
    requireObject(risk, field);
    requireKnownFields(risk, field, riskProperties);
    const [appetite, tolerance, capacity, exposure] = ["appetite", "tolerance", "capacity", "exposure"].map((key) => requireAmount(risk[key], `${field}.${key}`));
    if (!(appetite < tolerance && tolerance < capacity)) throw new TypeError(`${field} limits must increase strictly: appetite < tolerance < capacity`);
    return { label: requiredText(risk.label, `${field}.label`, { max: LIMITS.label }), appetite, tolerance, capacity, exposure };
  });
  requireDistinctText(risks.map((risk) => risk.label), "risks label");
  return { ...presentationText(value), exposureLabel, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), risks };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRiskTowers(chart, measureText, options, localize);
  return { body: React.createElement(RiskTowersBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
