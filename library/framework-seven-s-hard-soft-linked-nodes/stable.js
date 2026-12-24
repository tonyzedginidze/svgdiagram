import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText,
  requireAllOrNone, requireChoice, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { ALIGNMENT_KINDS, ALIGNMENT_KIND_IDS, BLOCKS, BLOCK_IDS, GROUP_FIELDS, SevenSBody, layoutSevenS } from "./framework-seven-s-hard-soft-linked-nodes.jsx";

export const id = "framework-seven-s-hard-soft-linked-nodes";

const LIMITS = Object.freeze({ label: 20, description: 70, groupLabel: 20, keyLabel: 24 });
const HEADING_FIELDS = Object.freeze(Object.values(GROUP_FIELDS));
const KEY_FIELDS = Object.freeze(Object.values(ALIGNMENT_KINDS).map((kind) => kind.field));

export const systemInstruction = `Show the McKinsey 7S model: seven interdependent organizational elements, with Shared values at the center and every element linked to every other. The hard elements are strategy, structure and systems; the soft elements are style, staff and skills. It suits organizational reviews, post-merger integration, transformation readiness, operating-model diagnostics, change-program assessments and team health checks.
Give blocks as exactly seven records, one per element, each with block (one of ${BLOCK_IDS.join(", ")}) and description: a specific finding of 1–${LIMITS.description} characters about that element in the request's situation, using the request's facts and your own knowledge. Add kind only when the request assesses alignment: aligned, partial (partly aligned) or unaligned (misaligned), for every element or for none; never invent an assessment the request does not support. Give hardLabel and softLabel (1–${LIMITS.groupLabel} characters each, distinct), the headings of the hard and soft groups in the request's language (such as Hard elements and Soft elements). When the blocks have kind, also give alignedLabel, partialLabel and unalignedLabel (1–${LIMITS.keyLabel} characters each, distinct), the key's names for the three marks in the request's language (such as Aligned, Partly aligned and Misaligned); they name these alignment meanings, never another status scale. Add label to all seven blocks only to translate the element names into the request's language, 1–${LIMITS.label} characters each and distinct; leave it out in English. Never invent numbers or dates. Links show the model's interdependence, not supplied causal relationships. ${presentationInstruction("that names the organization or change under review")}`;

const BLOCK_PROPERTIES = Object.freeze({
  block: { type: "string", enum: BLOCK_IDS },
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  kind: { type: "string", enum: ALIGNMENT_KIND_IDS },
});
const text = (max) => ({ type: "string", minLength: 1, maxLength: max });
const PARAMETER_PROPERTIES = Object.freeze({
  ...STABLE_RESPONSE_PROPERTIES,
  blocks: { type: "array", minItems: BLOCKS.length, maxItems: BLOCKS.length, items: { type: "object", additionalProperties: false, properties: BLOCK_PROPERTIES, required: ["block", "description"] } },
  ...Object.fromEntries(HEADING_FIELDS.map((field) => [field, text(LIMITS.groupLabel)])),
  ...Object.fromEntries(KEY_FIELDS.map((field) => [field, text(LIMITS.keyLabel)])),
});

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: PARAMETER_PROPERTIES,
  required: ["blocks", ...HEADING_FIELDS],
};

const OMITTED_OPTIONS = new Set(["colors", "palette", "iconShape", "iconSize", "iconPaint", "iconShell", "alignment"]);
export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !OMITTED_OPTIONS.has(name))),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validBlock(block, index) {
  const field = `blocks[${index}]`;
  requireKnownFields(block, field, BLOCK_PROPERTIES);
  const label = optionalText(block.label, `${field}.label`, { max: LIMITS.label });
  return {
    block: requireChoice(block.block, `${field}.block`, BLOCK_IDS),
    ...(label !== undefined && { label }),
    description: requiredText(block.description, `${field}.description`, { max: LIMITS.description }),
    ...(block.kind !== undefined && { kind: requireChoice(block.kind, `${field}.kind`, ALIGNMENT_KIND_IDS) }),
  };
}

// Headings named in the request's language: distinct from each other within their set.
function validHeadings(value, fields, max) {
  const headings = Object.fromEntries(fields.map((field) => [field, requiredText(value[field], field, { max })]));
  requireDistinctText(Object.values(headings), fields.join(", "));
  return headings;
}

export function validate(value) {
  requireKnownFields(value, "parameters", PARAMETER_PROPERTIES);
  requireList(value.blocks, "blocks", { min: BLOCKS.length, max: BLOCKS.length, noun: "blocks, one per 7S element" });
  const blocks = value.blocks.map(validBlock);
  const missing = BLOCK_IDS.filter((blockId) => !blocks.some((block) => block.block === blockId));
  if (missing.length) throw new TypeError(`blocks must include every 7S element once; missing ${missing.join(", ")}`);
  requireAllOrNone(blocks, "label", "Give label for all seven blocks or for none");
  requireAllOrNone(blocks, "kind", "Give kind for all seven blocks or for none");
  if (blocks[0].label !== undefined) requireDistinctText(blocks.map((block) => block.label), "blocks[].label");
  const marked = blocks[0].kind !== undefined;
  const unused = KEY_FIELDS.filter((field) => !marked && value[field] !== undefined);
  if (unused.length) throw new TypeError(`Leave out ${unused.join(", ")}: the key is drawn only when the blocks have kind`);
  return {
    ...presentationText(value),
    blocks,
    ...validHeadings(value, HEADING_FIELDS, LIMITS.groupLabel),
    ...(marked && validHeadings(value, KEY_FIELDS, LIMITS.keyLabel)),
  };
}

export function render({ title, subtext, ...model }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSevenS(model, measureText, options, localize);
  return {
    body: React.createElement(SevenSBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
