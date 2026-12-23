import React from "react";
import { DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { OVERLAP_KEYS, ThreeSetVennBody, layoutThreeSetVenn } from "./venn-three-circles-pairwise-labels.jsx";
export const id = "venn-three-circles-pairwise-labels";
export const systemInstruction = `Show exactly three supplied named sets, their three pair-only regions and the region common to all three. Preserve supplied membership; never invent overlap labels or complete a framework from assumptions. Sets have distinct names of 1–20 characters and optional descriptions of 1–40 characters, for all three or none. Each description is about the whole named set. Overlaps ab, ac and bc each have a supplied label of 1–24 characters: ab belongs to the first and second sets but excludes the third; ac belongs to first and third but excludes second; bc belongs to second and third but excludes first. The required center label of 1–18 characters belongs to all three sets. Never invent numbers, percentages, amounts or dates. Equal circle areas are schematic, never measured quantities, proportions or counts. ${presentationInstruction("that names the supplied membership model")}`;
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
export const responseSchema = { type: "object", properties: { ...STABLE_RESPONSE_PROPERTIES, sets: { type: "array", minItems: 3, maxItems: 3, items: { type: "object", properties: { name: text(20), description: text(40) }, required: ["name"] } }, overlaps: { type: "object", properties: Object.fromEntries(OVERLAP_KEYS.map(key => [key, text(24)])), required: OVERLAP_KEYS }, center: text(18) }, required: ["sets", "overlaps", "center"] };
export const options = { ...Object.fromEntries(["colors", "palette", "typography", "spacing"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])), accent: { type: "color", label: "Accent", optional: true } };
export function validate(value) {
  requireObject(value, "parameters"); requireList(value.sets, "sets", { min: 3, max: 3, noun: "sets" }); requireObject(value.overlaps, "overlaps");
  const sets = value.sets.map((set, index) => { const field = `sets[${index}]`; requireObject(set, field); const description = optionalText(set.description, `${field}.description`, { max: 40 }); return { name: requiredText(set.name, `${field}.name`, { max: 20 }), ...(description !== undefined && { description }) }; });
  requireAllOrNone(sets, "description", "Give descriptions for all three sets or none");
  if (new Set(sets.map(set => set.name.toLowerCase())).size !== 3) throw new TypeError("Set names must be distinct");
  return { ...presentationText(value), sets, overlaps: Object.fromEntries(OVERLAP_KEYS.map(key => [key, requiredText(value.overlaps[key], `overlaps.${key}`, { max: 24 })])), center: requiredText(value.center, "center", { max: 18 }) };
}
export function render(parameters, { measureText, options, label }) { const layout = layoutThreeSetVenn(parameters, measureText, options, label); return { body: React.createElement(ThreeSetVennBody, { layout, options }), width: layout.width, height: layout.height, text: { title: parameters.title, subtext: parameters.subtext } }; }
export default { id, systemInstruction, responseSchema, options, validate, render };
