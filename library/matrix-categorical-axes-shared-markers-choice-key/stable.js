import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireKnownFields, requireList, requireObject, requiredExactText, requiredText } from "svgdiagram-ai/kit";
import { CategoricalMapBody, layoutCategoricalMap } from "./matrix-categorical-axes-shared-markers-choice-key.jsx";
export const id = "matrix-categorical-axes-shared-markers-choice-key";
const pattern = "^[^\\p{Cc}\\p{Cf}\\p{Zl}\\p{Zp}]+(?![\\s\\S])";
const text = maxLength => ({ type: "string", minLength: 1, maxLength, pattern });
const optionProperties = { id: text(12), name: text(28) };
const criterionProperties = { id: text(12), name: text(24), low: text(20), high: text(20) };
const nodeProperties = { group: text(12), from: text(12), kind: { type: "string", enum: ["low", "balanced", "high", "unknown"] } };
const records = (properties, minItems, maxItems) => ({ type: "array", minItems, maxItems, items: { type: "object", additionalProperties: false, properties, required: Object.keys(properties) } });
export const responseSchema = { type: "object", additionalProperties: false, properties: { ...STABLE_RESPONSE_PROPERTIES, options: records(optionProperties, 3, 4), criteria: records(criterionProperties, 2, 2), nodes: records(nodeProperties, 6, 8) }, required: ["options", "criteria", "nodes"] };
// One marker can stand for several options, so markers keep the one accent instead of a per-option color.
export const options = {
  ...Object.fromEntries(["cardShape", "typography", "spacing"].map(name => [name, DESIGN_STYLE_OPTIONS[name]])),
  accent: { type: "color", label: "Accent", optional: true },
};
export const systemInstruction = `Map three or four named options jointly on two opposed categorical axes from supplied qualitative choices, such as competing brands on personalisation and pace, vendors on cost model and support depth, product concepts on complexity and audience, or initiatives on effort and reach. Give three or four options in source order, each with distinct exact id up to 12 characters and distinct name up to 28 naming the supplied option. Give exactly two criteria, first horizontal and second vertical, each with distinct exact id up to 12, distinct name up to 24 and distinct low/high descriptors up to 20 naming its supplied opposed meanings. Give exactly one node per option and criterion pair, with group exactly referencing the option id, from exactly referencing the criterion id, and kind low, balanced, high or unknown. Missing assignments are invalid, never converted to unknown. Low/high refer to the supplied meanings, never numeric scores or favorable judgments. Balanced is a supplied middle category, not an average. Complete known pairs occupy the exact categorical joint slot. Every coincident option pair shares one marker with all names grouped under its source-order position key. Position keys identify locations, never rank. A partially unknown option has no plotted marker; the unpositioned key keeps both exact supplied choices visible, including its known descriptor or balanced category and its unspecified category. All options may be partially or wholly unknown; keep their names and both supplied choices without invented positions. Equal spacing is schematic and does not measure distance, similarity, differentiation, share, strength, quality or preference. Coincidence means only the same two supplied categories, not equivalent options. Preserve source identities, wording, criteria order and exact choices. Within a shared location and the unpositioned key, preserve option source order. Text is semantic single-line text that may wrap, excluding Unicode control, format, line-separator and paragraph-separator categories. Never infer classification from names, product copy, market knowledge or missing research. Never add numeric values, scores, ranking, preferred choices, strategy, actual market evidence or success claims. When the request is a made-up example, say so briefly in the subtext; never label the request's own choices as fictional or illustrative. ${presentationInstruction("that names the supplied joint positions")}`;
function display(value, field, schema, exact = false) {
  if (typeof value === "string" && !new RegExp(pattern, "u").test(value)) throw new TypeError(`${field} must use supported single-line text`);
  return (exact ? requiredExactText : requiredText)(value, field, { max: schema.maxLength });
}
function list(value, field, properties, min, max) {
  requireList(value, field, { min, max, noun: field });
  return value.map((record, i) => { const path = `${field}[${i}]`; requireObject(record, path); requireKnownFields(record, path, properties); return Object.fromEntries(Object.entries(properties).map(([key, schema]) => [key, schema.enum ? requireChoice(record[key], `${path}.${key}`, schema.enum) : display(record[key], `${path}.${key}`, schema, ["id", "group", "from"].includes(key))])); });
}
export function validate(value) {
  requireObject(value, "parameters"); requireKnownFields(value, "parameters", responseSchema.properties);
  const options = list(value.options, "options", optionProperties, 3, 4), criteria = list(value.criteria, "criteria", criterionProperties, 2, 2), nodes = list(value.nodes, "nodes", nodeProperties, options.length * 2, options.length * 2);
  for (const [field, entries] of [["options", options], ["criteria", criteria]]) {
    if (new Set(entries.map(entry => entry.id)).size !== entries.length) throw new TypeError(`${field} ids must be distinct`);
    requireDistinctText(entries.map(entry => entry.name), `${field} names`);
  }
  criteria.forEach((criterion, i) => requireDistinctText([criterion.low, criterion.high], `criteria[${i}] opposed meanings`));
  const pairs = new Set();
  nodes.forEach(node => {
    if (!options.some(option => option.id === node.group) || !criteria.some(criterion => criterion.id === node.from)) throw new TypeError("Choices require exact supplied option and criterion references");
    const pair = JSON.stringify([node.group, node.from]); if (pairs.has(pair)) throw new TypeError("Every option/criterion pair must occur exactly once"); pairs.add(pair);
  });
  return { ...presentationText(value), options, criteria, nodes };
}
export function render({ title, subtext, ...parameters }, { measureText, options = {}, label: localize = englishLabels }) {
  const layout = layoutCategoricalMap(parameters, measureText, options, localize);
  return { body: React.createElement(CategoricalMapBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, responseSchema, systemInstruction, options, validate, render };
