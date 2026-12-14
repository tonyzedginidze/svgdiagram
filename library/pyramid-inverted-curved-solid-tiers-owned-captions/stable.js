import React from "react";
import { STABLE_RESPONSE_PROPERTIES, DESIGN_STYLE_OPTIONS, presentationInstruction, presentationText, requireKnownFields, requireList, requiredText, requireDistinctText } from "svgdiagram-ai/kit";
import { InvertedConeBody, layoutInvertedCone } from "./pyramid-inverted-curved-solid-tiers-owned-captions.jsx";
export const id = "pyramid-inverted-curved-solid-tiers-owned-captions";
const properties = { title: { type: "string", minLength: 1, maxLength: 24 }, description: { type: "string", minLength: 1, maxLength: 48 } };
export const responseSchema = { type: "object", additionalProperties: false, properties: { ...STABLE_RESPONSE_PROPERTIES, levels: { type: "array", minItems: 3, maxItems: 4, items: { type: "object", additionalProperties: false, properties, required: Object.keys(properties) } } }, required: ["levels"] };
export const systemInstruction = "Show three to four ordered levels in one inverted solid cone with curved tier boundaries. Useful for an editorial inverted pyramid, narrowing priorities or a broad-to-specific explanation. Supply levels from the broad upper level to the pointed bottom, each title up to 24 and description up to 48 characters. Preserve that order and wording. Every tier owns its upright title and description inside the front face; the final tip sits below its caption. Width, height and depth are schematic, not quantities or measured conversion. Never infer percentages, authority, importance or a hierarchy not supplied. " + presentationInstruction("that names the inverted hierarchy");
export function validate(value) {
 requireKnownFields(value, "parameters", responseSchema.properties);
 const levels = requireList(value.levels, "levels", { min: 3, max: 4 }).map((level, i) => { const field = `levels[${i}]`; requireKnownFields(level, field, properties); return { title: requiredText(level.title, `${field}.title`, { max: 24 }), description: requiredText(level.description, `${field}.description`, { max: 48 }) }; });
 requireDistinctText(levels.map(({ title }) => title), "Level titles"); return { ...presentationText(value), levels };
}
export const options = { typography: DESIGN_STYLE_OPTIONS.typography, finish: DESIGN_STYLE_OPTIONS.finish };
export function render(parameters, { measureText, options }) { const layout = layoutInvertedCone(parameters, measureText, options); return { body: React.createElement(InvertedConeBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) }; }
export default { id, systemInstruction, responseSchema, options, validate, render };
