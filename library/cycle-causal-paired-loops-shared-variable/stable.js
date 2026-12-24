import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireKnownFields, requireList, requireObject, requiredExactText, requiredText } from "svgdiagram-ai/kit";
import { FeedbackBody, layoutFeedback } from "./cycle-causal-paired-loops-shared-variable.jsx";

export const id = "cycle-causal-paired-loops-shared-variable";
const DISPLAY_PATTERN = "^[^\\p{Cc}\\p{Cf}\\p{Zl}\\p{Zp}]+(?![\\s\\S])";
const text = maxLength => ({ type: "string", minLength: 1, maxLength, pattern: DISPLAY_PATTERN });
const variableProperties = { id: text(3), title: text(24) };
const variableSchema = { type: "object", additionalProperties: false, properties: variableProperties, required: Object.keys(variableProperties) };
const loopProperties = { title: text(28), nodes: { type: "array", minItems: 2, maxItems: 2, items: variableSchema } };
const loopSchema = { type: "object", additionalProperties: false, properties: loopProperties, required: Object.keys(loopProperties) };
const edgeProperties = { from: text(3), to: text(3), polarity: { type: "string", enum: ["positive", "negative"] } };
export const responseSchema = { type: "object", additionalProperties: false, properties: {
  ...STABLE_RESPONSE_PROPERTIES, subject: variableSchema, left: loopSchema, right: loopSchema,
  edges: { type: "array", minItems: 6, maxItems: 6, items: { type: "object", additionalProperties: false, properties: edgeProperties, required: Object.keys(edgeProperties) } },
}, required: ["subject", "left", "right", "edges"] };
export const options = {
  ...Object.fromEntries(["cardShape", "shadow", "finish", "typography", "spacing"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])),
  borderWeight: DESIGN_STYLE_OPTIONS.borderWeight,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};
export const systemInstruction = `Show two explicitly supplied causal feedback loops that share one actual variable, such as a growth loop and a limiting loop in a product, team, market, service or ecosystem. Give subject with exact id, a short display key of 1 to 3 capital letters or digits starting with a letter drawn beside its title (such as E or SQ, never a slug like v_energy), and title up to 24 naming the shared variable. Give left and right, each with a supplied distinct title up to 28 naming its hypothesis and exactly two nodes in loop travel order: nodes[0] is the variable the shared variable directly influences, and nodes[1] is the variable that nodes[0] influences and that in turn influences the shared variable. Follow the direction each stated influence runs; never reverse a stated cause and effect to fit this order. Each node has its own exact id, a short display key of 1 to 3 capital letters or digits starting with a letter in the same style, and distinct variable title up to 24. All five variable ids are globally distinct; draw subject once. Give exactly six edges with exact from and to references and supplied polarity positive or negative: subject to left.nodes[0], left.nodes[0] to left.nodes[1], left.nodes[1] to subject, subject to right.nodes[0], right.nodes[0] to right.nodes[1], right.nodes[1] to subject. Each exact pair occurs once. Edge array order may vary. These edges are explicit source assertions, never inferred from variable wording or ordering. Positive means that a source increase or decrease moves the target above or below its otherwise level in the same relative direction, with other influences held fixed. Negative means the opposite relative direction. These signs are neither good/bad judgments nor a statement that variables actually rose or fell. The two paths share a genuine influence junction, never an overpass or one continuous phase sequence. Preserve loop membership, source ordering and exact edge polarity without inventing a missing influence or variable. Missing or unknown polarity is unsupported, not zero. Owned labels and exact keys use single-line displayable text excluding Unicode control, format, line-separator and paragraph-separator categories. Exact keys preserve internal spaces and punctuation without boundary whitespace; variable and hypothesis labels are semantic text that may wrap. Never infer forecast, proven causality, magnitude, timing, stability, equilibrium, loop dominance, success, score or status. Identify fictional hypotheses in subtext. ${presentationInstruction("that names the shared variable and its two proposed feedback loops")}`;

function display(value, field, schema, exact = false) {
  if (typeof value === "string" && !new RegExp(DISPLAY_PATTERN, "u").test(value)) throw new TypeError(`${field} must use supported single-line text`);
  return (exact ? requiredExactText : requiredText)(value, field, { max: schema.maxLength });
}
function variable(value, field) {
  requireObject(value, field); requireKnownFields(value, field, variableProperties);
  return { id: display(value.id, `${field}.id`, variableProperties.id, true), title: display(value.title, `${field}.title`, variableProperties.title) };
}
function hypothesis(value, field) {
  requireObject(value, field); requireKnownFields(value, field, loopProperties);
  requireList(value.nodes, `${field}.nodes`, { min: 2, max: 2, noun: "loop variables" });
  return { title: display(value.title, `${field}.title`, loopProperties.title), nodes: value.nodes.map((node, i) => variable(node, `${field}.nodes[${i}]`)) };
}
export function validate(value) {
  requireObject(value, "parameters"); requireKnownFields(value, "parameters", responseSchema.properties);
  const subject = variable(value.subject, "subject"), left = hypothesis(value.left, "left"), right = hypothesis(value.right, "right");
  const variables = [subject, ...left.nodes, ...right.nodes];
  if (new Set(variables.map(node => node.id)).size !== variables.length) throw new TypeError("All five variable ids must be distinct");
  requireDistinctText(variables.map(node => node.title), "variable names");
  requireDistinctText([left.title, right.title], "hypothesis names");
  requireList(value.edges, "edges", { min: 6, max: 6, noun: "explicit influence links" });
  const expected = [left, right].flatMap(loop => [[subject.id, loop.nodes[0].id], [loop.nodes[0].id, loop.nodes[1].id], [loop.nodes[1].id, subject.id]]).map(pair => JSON.stringify(pair));
  const seen = new Set();
  const edges = value.edges.map((edge, i) => {
    const field = `edges[${i}]`;
    requireObject(edge, field); requireKnownFields(edge, field, edgeProperties);
    const from = display(edge.from, `${field}.from`, edgeProperties.from, true), to = display(edge.to, `${field}.to`, edgeProperties.to, true);
    const polarity = requireChoice(edge.polarity, `${field}.polarity`, edgeProperties.polarity.enum), pair = JSON.stringify([from, to]);
    if (!expected.includes(pair)) throw new TypeError(`${field} must name one exact supplied loop link; ${from} to ${to} is unsupported`);
    if (seen.has(pair)) throw new TypeError(`${field} repeats the exact influence ${from} to ${to}`);
    seen.add(pair);
    return { from, to, polarity };
  });
  return { ...presentationText(value), subject, left, right, edges };
}
export function render({ title, subtext, ...parameters }, { measureText, options, theme, label: localize = englishLabels }) {
  const layout = layoutFeedback(parameters, measureText, theme.radius, options, localize);
  return { body: React.createElement(FeedbackBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, responseSchema, systemInstruction, options, validate, render };
