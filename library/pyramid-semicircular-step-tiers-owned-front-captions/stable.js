import React from "react";
import { STABLE_RESPONSE_PROPERTIES, DESIGN_STYLE_OPTIONS, presentationInstruction, presentationText, requireKnownFields, requireList, requiredText, requireDistinctText } from "svgdiagram-ai/kit";
import { SemicircularTiersBody, layoutSemicircularTiers } from "./pyramid-semicircular-step-tiers-owned-front-captions.jsx";
export const id = "pyramid-semicircular-step-tiers-owned-front-captions";
const properties = { title: { type: "string", minLength: 1, maxLength: 24 }, description: { type: "string", minLength: 1, maxLength: 48 } };
export const responseSchema = { type: "object", additionalProperties: false, properties: { ...STABLE_RESPONSE_PROPERTIES, levels: { type: "array", minItems: 3, maxItems: 3, items: { type: "object", additionalProperties: false, properties, required: Object.keys(properties) } } }, required: ["levels"] };
export const systemInstruction = "Show three ordered levels as nested semicircular stepped solids, from the smallest upper focus to the broad lower foundation. Suitable for strategy levels, learning progression or service tiers. levels contains exactly three distinct titles up to 24 and descriptions up to 48 characters, in supplied top-to-bottom order. Each front face owns its upright title and description. Width and height indicate qualitative hierarchy only, never quantities, conversion rates or time. Do not infer a hierarchy or cumulative benefits that the user did not supply. " + presentationInstruction("that names the ordered hierarchy");
export function validate(value) {
 requireKnownFields(value, "parameters", responseSchema.properties);
 const levels = requireList(value.levels, "levels", { min: 3, max: 3 }).map((level, i) => { const field = `levels[${i}]`; requireKnownFields(level, field, properties); return { title: requiredText(level.title, `${field}.title`, { max: 24 }), description: requiredText(level.description, `${field}.description`, { max: 48 }) }; });
 requireDistinctText(levels.map(({ title }) => title), "Level titles"); return { ...presentationText(value), levels };
}
export const options = { typography: DESIGN_STYLE_OPTIONS.typography, finish: DESIGN_STYLE_OPTIONS.finish };
export function render(parameters, { measureText, options }) { const layout = layoutSemicircularTiers(parameters, measureText, options); return { body: React.createElement(SemicircularTiersBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) }; }
export default { id, systemInstruction, responseSchema, options, validate, render };
