import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireKnownFields, requireList, requiredExactText, requiredText } from "svgdiagram-ai/kit";
import { INDUSTRY_KINDS, IndustryForcesBody, layoutIndustryForces } from "./framework-industry-five-forces-boundary-fields.jsx";

export const id = "framework-industry-five-forces-boundary-fields";
const TEXT_PATTERN = "^[^\\p{Cc}\\p{Cf}\\p{Zl}\\p{Zp}]+(?![\\s\\S])";
const text = maxLength => ({ type: "string", minLength: 1, maxLength, pattern: TEXT_PATTERN });
const subjectProperties = { title: text(28) };
const nodeProperties = { id: text(3), kind: { type: "string", enum: INDUSTRY_KINDS }, title: text(48) };
export const responseSchema = { type: "object", additionalProperties: false, properties: {
  ...STABLE_RESPONSE_PROPERTIES,
  subject: { type: "object", additionalProperties: false, properties: subjectProperties, required: ["title"] },
  nodes: { type: "array", minItems: 1, maxItems: 8, items: { type: "object", additionalProperties: false, properties: nodeProperties, required: Object.keys(nodeProperties) } },
}, required: ["subject", "nodes"] };
export const systemInstruction = `Show an explicitly supplied qualitative Five Forces industry discussion following the HBS Institute for Strategy and Competitiveness roles. Give subject.title up to 28 naming the industry being considered. Give one to eight nodes overall, zero to two per kind entrants, suppliers, buyers, substitutes or rivalry. Each node has a globally distinct exact id, a short display key of 1 to 3 capital letters or digits starting with a letter drawn beside its factor (such as E1, S2 or B1, never a slug like sub-transit), kind giving its supplied competitive role and title up to 48 naming its supplied factor. Entrants means threat of new entrants; substitutes means threat from other ways to meet the underlying need; suppliers and buyers mean their respective bargaining power; rivalry means competition among existing industry competitors. Preserve those supplied classifications without deriving them from factor wording. Rivalry sits inside the named industry field; the four other roles attach at its external boundaries. All five roles remain visible, with No factor supplied when empty, meaning unknown rather than zero pressure or proof that a force is absent. Preserve source order within each role and distinct identities when factor titles repeat. Role fields, attachment sizes and factor counts are schematic: they do not encode measured strength, equal power, profitability, priorities, probabilities, timing, causal certainty or a winner. These attachments identify framework roles, not a commodity flow, action sequence or observed effect. Owned text is single-line semantic text excluding Unicode control, format and line/paragraph separator categories; exact visible ids preserve literal case, punctuation and internal ordinary spaces without boundary whitespace. Never invent industry observations, factors, numeric scores, evidence, observed results, quantities, dates, status, recommendations or outcomes. Identify fictional hypotheses or proposed discussion factors visibly in presentation text. ${presentationInstruction("that names the industry and its competitive questions")}`;
const STYLE_KEYS = ["cardShape", "cardFill", "borderWeight", "shadow", "finish", "typography", "spacing", "colors", "palette"];
export const options = { ...Object.fromEntries(STYLE_KEYS.map(key => [key, DESIGN_STYLE_OPTIONS[key]])), accent: { type: "color", label: "Accent", optional: true } };

function semanticText(value, field, max, exact = false) {
  if (typeof value !== "string" || !new RegExp(TEXT_PATTERN, "u").test(value)) throw new TypeError(`${field} must use single-line text without control, format or separator characters`);
  return exact ? requiredExactText(value, field, { max }) : requiredText(value, field, { max });
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireKnownFields(value.subject, "subject", subjectProperties);
  const subject = { title: semanticText(value.subject.title, "subject.title", 28) };
  requireList(value.nodes, "nodes", { min: 1, max: 8, noun: "supplied competitive factors" });
  const nodes = value.nodes.map((node, index) => {
    const field = `nodes[${index}]`;
    requireKnownFields(node, field, nodeProperties);
    return { id: semanticText(node.id, `${field}.id`, 3, true), kind: requireChoice(node.kind, `${field}.kind`, INDUSTRY_KINDS), title: semanticText(node.title, `${field}.title`, 48) };
  });
  if (new Set(nodes.map(node => node.id)).size !== nodes.length) throw new TypeError("Competitive factor ids must be distinct exact identifiers");
  for (const kind of INDUSTRY_KINDS) if (nodes.filter(node => node.kind === kind).length > 2) throw new TypeError(`${kind} supports at most two explicitly supplied factors`);
  return { ...presentationText(value), subject, nodes };
}

export function render(parameters, { measureText, options, theme, label: localize = englishLabels }) {
  const layout = layoutIndustryForces(parameters, measureText, theme.radius, options, localize);
  return { body: React.createElement(IndustryForcesBody, { layout, options }), width: layout.width, height: layout.height, text: { title: parameters.title, subtext: parameters.subtext } };
}
export default { id, responseSchema, systemInstruction, options, validate, render };
