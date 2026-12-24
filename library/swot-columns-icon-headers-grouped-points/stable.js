import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, SWOT_LABEL_MAX, SWOT_PARTS, presentationInstruction, presentationText,
  requireList, requireObject, requiredText, swotSchema, validateSwot,
} from "svgdiagram-ai/kit";
import { SwotColumnsBody, layoutSwotColumns } from "./swot-columns-icon-headers-grouped-points.jsx";

export const id = "swot-columns-icon-headers-grouped-points";
const pointMax = 64;
export const systemInstruction = `Show one subject's SWOT analysis as four columns grouped into internal and external factors. Use for a company, product, team, project or plan whose strengths, weaknesses, opportunities and threats should be distinguished.
Each required part has two to six neutral points up to 64 characters. Strengths and weaknesses describe internal capabilities or limitations; opportunities and threats describe external conditions. Preserve supplied point order. Give each part an optional label up to20 characters to translate its SWOT name, for all four parts or none; otherwise the built-in names in the diagram language are drawn. Optional groups contains exactly two names up to20 characters, internal then external, to translate those group names. Omit groups to use the built-in group names in the diagram language. Use the request's facts and established knowledge for specific, informative points. Never invent quantities, percentages, measurements, dates or people. Do not turn weaknesses into strengths or external threats into internal problems. ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    groups: { type: "array", minItems: 2, maxItems: 2, items: { type: "string", minLength: 1, maxLength: SWOT_LABEL_MAX } },
    ...swotSchema({ pointMax }),
  },
  required: SWOT_PARTS.map(part => part.key),
};
export const options = { ...DESIGN_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };

export function validate(value) {
  requireObject(value, "parameters");
  let groups;
  if (value.groups !== undefined) {
    requireList(value.groups, "groups", { min: 2, max: 2, noun: "group names, internal then external" });
    groups = value.groups.map((group, index) => requiredText(group, `groups[${index}]`, { max: SWOT_LABEL_MAX }));
  }
  return { ...presentationText(value), ...(groups !== undefined && { groups }), ...validateSwot(value, { pointMax }) };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const parts = SWOT_PARTS.map(part => ({ ...part, label: parameters[part.key].label ?? localize(part.label), points: parameters[part.key].points }));
  const groups = parameters.groups ?? [localize("Internal"), localize("External")];
  const layout = layoutSwotColumns({ parts, groups }, measureText, options);
  return { body: React.createElement(SwotColumnsBody, { parts, layout, options }), width: layout.width, height: layout.height, text: { title: parameters.title, subtext: parameters.subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
