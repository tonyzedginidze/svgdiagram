import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, SWOT_LABEL_MAX, SWOT_PARTS,
  labelComparisonKey, presentationInstruction, presentationText, requireObject, requireList,
  requiredText, requireDistinctIdentifiers, requireDistinctText, requireChoice,
} from "svgdiagram-ai/kit";
import { layoutTowsMatrix, TowsMatrixBody } from "./swot-tows-factor-headers-linked-strategy-matrix.jsx";

export const id = "swot-tows-factor-headers-linked-strategy-matrix";
const GROUPS = SWOT_PARTS.map(part => part.key);
const LIMITS = Object.freeze({ factorCount: 8, factorsPerGroup: 2, id: 12, label: 56, strategyCount: 6, strategiesPerCell: 2, description: 112 });
const referenceSchema = { type: "string", minLength: 1, maxLength: LIMITS.id };
export const systemInstruction = `Show supplied SWOT factors and proposed TOWS strategies in fixed strength/opportunity, weakness/opportunity, strength/threat and weakness/threat intersections. Use for strategic planning that keeps each possible action traceable to its source factors.
Give 4–8 factors, with 1–2 per strengths, weaknesses, opportunities and threats. Each has a distinct exact id of 1–12 characters, group naming its supplied classification, and label of 1–56 characters. Strengths and weaknesses are internal; opportunities and threats are external. Preserve source classification and within-group order.
Give 0–6 strategies, at most two in any intersection. Each from is an exact internal factor id, to an exact external factor id, and description of 1–112 characters describes one proposed action. Preserve strategy order within each intersection. A factor may support several distinct actions, but each action references one exact internal/external pair. Never invent a strategy to fill an unknown intersection or silently swap references. Keep supplied actions; only develop possible actions when the request explicitly asks for proposals. Do not invent evidence, guarantees, quantities, percentages, measurements, dates, people or commitments. Identify hypothetical examples visibly and distinguish proposals from factual observations.
Optional groups translates factor headers: exactly four objects, each with one distinct group naming a SWOT classification and a distinct label of 1–20 characters. Omit groups for the built-in headers in the diagram language; never use translated text as the classification or a factor reference. ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    factors: { type: "array", minItems: 4, maxItems: LIMITS.factorCount, items: {
      type: "object", properties: {
        id: referenceSchema,
        group: { type: "string", enum: GROUPS },
        label: { type: "string", minLength: 1, maxLength: LIMITS.label },
      }, required: ["id", "group", "label"],
    } },
    strategies: { type: "array", minItems: 0, maxItems: LIMITS.strategyCount, items: {
      type: "object", properties: {
        from: referenceSchema, to: referenceSchema,
        description: { type: "string", minLength: 1, maxLength: LIMITS.description },
      }, required: ["from", "to", "description"],
    } },
    groups: { type: "array", minItems: 4, maxItems: 4, items: {
      type: "object", properties: {
        group: { type: "string", enum: GROUPS },
        label: { type: "string", minLength: 1, maxLength: SWOT_LABEL_MAX },
      }, required: ["group", "label"],
    } },
  },
  required: ["factors", "strategies"],
};
export const options = {
  ...Object.fromEntries(["cardShape", "cardFill", "colors", "palette", "borderWeight", "shadow", "typography", "spacing", "alignment", "finish"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  const factors = requireList(value.factors, "factors", { min: 4, max: LIMITS.factorCount, noun: "factors" }).map((factor, index) => {
    const field = `factors[${index}]`;
    requireObject(factor, field);
    return { id: requiredText(factor.id, `${field}.id`, { max: LIMITS.id }), group: requireChoice(factor.group, `${field}.group`, GROUPS), label: requiredText(factor.label, `${field}.label`, { max: LIMITS.label }) };
  });
  requireDistinctIdentifiers(factors.map(factor => factor.id), "factor ids");
  for (const group of GROUPS) requireList(factors.filter(factor => factor.group === group), group, { min: 1, max: LIMITS.factorsPerGroup, noun: "factors" });
  const byId = new Map(factors.map(factor => [factor.id, factor]));
  const strategies = requireList(value.strategies, "strategies", { max: LIMITS.strategyCount, noun: "proposed strategies" }).map((strategy, index) => {
    const field = `strategies[${index}]`;
    requireObject(strategy, field);
    const from = requiredText(strategy.from, `${field}.from`, { max: LIMITS.id });
    const to = requiredText(strategy.to, `${field}.to`, { max: LIMITS.id });
    if (!["strengths", "weaknesses"].includes(byId.get(from)?.group) || !["opportunities", "threats"].includes(byId.get(to)?.group)) throw new TypeError(`${field} needs exact internal and external factor references: from ${from}, to ${to}`);
    return { from, to, description: requiredText(strategy.description, `${field}.description`, { max: LIMITS.description }) };
  });
  const seen = new Set();
  const counts = new Map();
  for (const strategy of strategies) {
    const key = `${strategy.from}\u0000${strategy.to}\u0000${labelComparisonKey(strategy.description)}`;
    if (seen.has(key)) throw new TypeError("strategies must not repeat the same action and factor references");
    seen.add(key);
    const cell = `${byId.get(strategy.from).group}/${byId.get(strategy.to).group}`;
    counts.set(cell, (counts.get(cell) ?? 0) + 1);
    if (counts.get(cell) > LIMITS.strategiesPerCell) throw new TypeError(`TOWS intersection ${cell} supports at most ${LIMITS.strategiesPerCell} strategies`);
  }
  let groups;
  if (value.groups !== undefined) {
    groups = requireList(value.groups, "groups", { min: 4, max: 4, noun: "translated SWOT headers" }).map((group, index) => {
      const field = `groups[${index}]`;
      requireObject(group, field);
      return { group: requireChoice(group.group, `${field}.group`, GROUPS), label: requiredText(group.label, `${field}.label`, { max: SWOT_LABEL_MAX }) };
    });
    requireDistinctIdentifiers(groups.map(group => group.group), "translated header groups");
    requireDistinctText(groups.map(group => group.label), "translated header labels");
  }
  return { ...presentationText(value), factors, strategies, ...(groups !== undefined && { groups }) };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTowsMatrix(parameters, measureText, options, localize);
  return { body: React.createElement(TowsMatrixBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
