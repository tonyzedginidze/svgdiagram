import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { OpposedTiersBody, layoutOpposedTiers } from "./comparison-isometric-opposed-pyramid-tiers-paired-values.jsx";

export const id = "comparison-isometric-opposed-pyramid-tiers-paired-values";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const levelProperties = { label: text(22), before: text(32), after: text(32) };
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    beforeLabel: text(24), afterLabel: text(24),
    levels: { type: "array", minItems: 3, maxItems: 4, items: { type: "object", additionalProperties: false, properties: levelProperties, required: Object.keys(levelProperties) } },
  },
  required: ["beforeLabel", "afterLabel", "levels"],
};
export const systemInstruction = `Compare two named perspectives across three or four shared ordered levels as opposed solid tiered hierarchies. Suitable for central versus local responsibilities, paired service-tier roles or two learning perspectives. Give distinct beforeLabel and afterLabel up to 24 characters naming the two columns. Give levels in supplied top-to-bottom order, each with a distinct label up to 22 characters and short before and after descriptions up to 32 characters each. Each record owns its exact pair; never draw independent lists as corresponding rows. The first stack narrows downward and the second upward, but widths, areas and heights are schematic rather than numbers, contributions, importance or preference. Preserve the supplied hierarchy and wording; use specific descriptions without inventing measurements, numbers, dates or favorable judgments. ${presentationInstruction("that names the paired hierarchies")}`;
export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish, palette: DESIGN_STYLE_OPTIONS.palette };

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const beforeLabel = requiredText(value.beforeLabel, "beforeLabel", { max: 24 }), afterLabel = requiredText(value.afterLabel, "afterLabel", { max: 24 });
  requireDistinctText([beforeLabel, afterLabel], "perspective names");
  const levels = requireList(value.levels, "levels", { min: 3, max: 4, noun: "paired levels" }).map((entry, index) => {
    const field = `levels[${index}]`;
    requireKnownFields(entry, field, levelProperties);
    return { label: requiredText(entry.label, `${field}.label`, { max: 22 }), before: requiredText(entry.before, `${field}.before`, { max: 32 }), after: requiredText(entry.after, `${field}.after`, { max: 32 }) };
  });
  requireDistinctText(levels.map(level => level.label), "level names");
  return { ...presentationText(value), beforeLabel, afterLabel, levels };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutOpposedTiers(parameters, measureText, options);
  return { body: React.createElement(OpposedTiersBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
