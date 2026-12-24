import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredExactText, requiredText } from "svgdiagram-ai/kit";
import { PairedExampleBody, layoutPairedExamples } from "./comparison-principle-preferred-avoided-example-fields.jsx";

export const id = "comparison-principle-preferred-avoided-example-fields";
const displayPattern = "^[^\\p{Cc}\\p{Cf}\\p{Zl}\\p{Zp}]+(?![\\s\\S])";
const literalCharacters = "(?:(?![\\p{Cc}\\p{Cf}\\p{Zl}\\p{Zp}])[\\s\\S]|\\n)*";
const literalEnd = "$(?![\\s\\S])";
const samplePattern = `^(?=(?:[^\\n]*\\n){0,1}[^\\n]*${literalEnd})${literalCharacters}${literalEnd}`;
const text = maxLength => ({ type: "string", minLength: 1, maxLength, pattern: displayPattern });
const sampleProperties = { text: { type: "string", minLength: 1, maxLength: 60, pattern: samplePattern } };
const sampleSchema = { type: "object", additionalProperties: false, properties: sampleProperties, required: ["text"] };
const subjectProperties = { title: text(28), description: text(48) };
const rowProperties = { id: text(12), label: text(28), left: sampleSchema, right: sampleSchema };
export const responseSchema = { type: "object", additionalProperties: false, properties: {
  ...STABLE_RESPONSE_PROPERTIES,
  subject: { type: "object", additionalProperties: false, properties: subjectProperties, required: ["title"] },
  doLabel: text(20), dontLabel: text(20),
  rows: { type: "array", minItems: 2, maxItems: 4, items: { type: "object", additionalProperties: false, properties: rowProperties, required: Object.keys(rowProperties) } },
}, required: ["subject", "doLabel", "dontLabel", "rows"] };
export const options = {
  ...Object.fromEntries(["cardShape", "shadow", "finish", "typography", "spacing"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])),
  borderWeight: DESIGN_STYLE_OPTIONS.borderWeight,
  accent: { type: "color", label: "Accent", optional: true },
};
export const systemInstruction = `Show supplied guidance principles as exact paired examples, never automatic rewrites: brand voice, interface copy, support replies, documentation style, naming conventions, inclusive language or similar written practice. Give subject.title of 1 to 28 characters naming what the guidance applies to and independently optional subject.description of 1 to 48 giving its context. Give distinct doLabel and dontLabel of 1 to 20 naming the preferred and avoided example fields. Give 2 to 4 rows in supplied principle order, each with distinct exact id of 1 to 12, distinct label of 1 to 28 naming its supplied principle, left.text holding that principle's exact preferred example and right.text holding its exact example to avoid. Every sample contains 1 to 60 characters and at most two literal source lines separated by LF. Preserve words, case, punctuation, leading/trailing/repeated spaces and declared blank LF lines; do not trim, paraphrase, wrap, correct or replace examples. Unicode control, format, line-separator and paragraph-separator categories are unsupported except the declared LF source separator in samples. Headings and ids are single-line semantic text. Repeated sample wording across different principles is valid. The supplied pairing establishes guidance correspondence only, never a computed score, inferred assessment or observed audience response. Never invent examples, attribution, testimonials, endorsements, numbers, outcomes, dates or policy obligations. Identify fictional examples visibly in subtext. ${presentationInstruction("that names the guidance")}`;
function lexical(value, field, schema) {
  if (typeof value === "string" && !new RegExp(schema.pattern, "u").test(value)) throw new TypeError(`${field} must preserve supported displayable text; samples allow at most two LF lines and headings are single-line`);
}
function semantic(value, field, schema, optional = false) {
  if (value !== undefined) lexical(value, field, schema);
  return optional ? optionalText(value, field, { max: schema.maxLength }) : requiredText(value, field, { max: schema.maxLength });
}
function sample(value, field) {
  requireObject(value, field);
  requireKnownFields(value, field, sampleProperties);
  lexical(value.text, `${field}.text`, sampleProperties.text);
  requiredText(value.text, `${field}.text`, { max: 60 });
  return { text: value.text };
}
export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.subject, "subject");
  requireKnownFields(value.subject, "subject", subjectProperties);
  const description = semantic(value.subject.description, "subject.description", subjectProperties.description, true);
  const subject = { title: semantic(value.subject.title, "subject.title", subjectProperties.title), ...(description !== undefined && { description }) };
  const doLabel = semantic(value.doLabel, "doLabel", responseSchema.properties.doLabel);
  const dontLabel = semantic(value.dontLabel, "dontLabel", responseSchema.properties.dontLabel);
  requireDistinctText([doLabel, dontLabel], "example field labels");
  requireList(value.rows, "rows", { min: 2, max: 4, noun: "paired principles" });
  const rows = value.rows.map((row, i) => {
    const field = `rows[${i}]`;
    requireObject(row, field);
    requireKnownFields(row, field, rowProperties);
    lexical(row.id, `${field}.id`, rowProperties.id);
    return { id: requiredExactText(row.id, `${field}.id`, { max: 12 }), label: semantic(row.label, `${field}.label`, rowProperties.label), left: sample(row.left, `${field}.left`), right: sample(row.right, `${field}.right`) };
  });
  if (new Set(rows.map(row => row.id)).size !== rows.length) throw new TypeError("Every principle requires a distinct exact id");
  requireDistinctText(rows.map(row => row.label), "principles");
  return { ...presentationText(value), subject, doLabel, dontLabel, rows };
}
export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPairedExamples(parameters, measureText, options, localize);
  return { body: React.createElement(PairedExampleBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, responseSchema, systemInstruction, options, validate, render };
