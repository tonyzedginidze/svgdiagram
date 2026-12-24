import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { PerimeterFenceBody, layoutPerimeterFence } from "./framework-perimeter-fence-missing-pickets.jsx";

export const id = "framework-perimeter-fence-missing-pickets";

// longestShare: the longest section may hold at most this share of the other sections' pickets, so the plot closes as
// an open shape rather than a sliver.
const LIMITS = Object.freeze({ sections: { min: 4, max: 8 }, label: 24, valueLabel: 24, plannedCount: { min: 3, max: 16 }, longestShare: 0.8 });

export const systemInstruction = `Show coverage around a whole perimeter as an isometric picket fence enclosing a plot: ${LIMITS.sections.min} to ${LIMITS.sections.max} fence sections, one per domain, every picket one required item, each missing item a gap with its picket lying fallen beside it. Use for security controls by domain, compliance requirements by framework area, audit findings closed by function, safety checks by site zone, or policy coverage by region.
Give the sections in the order to place them clockwise around the plot, starting at the back, each with a label of 1 to ${LIMITS.label} characters naming the domain, plannedCount: the whole number of required items in that domain (${LIMITS.plannedCount.min} to ${LIMITS.plannedCount.max}), and actualCount: how many of them are in place (0 to plannedCount). The largest plannedCount may be at most ${LIMITS.longestShare * 100}% of the other sections' plannedCounts added together. Take every count from the request; never invent or estimate one. Sections are as long as their plannedCount; gap positions within a section are spread evenly for the picture only.
valueLabel (1 to ${LIMITS.valueLabel} characters) names what one picket counts, such as Required controls.
${presentationInstruction("that names what the perimeter covers")}`;

const sectionProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  plannedCount: { type: "integer", minimum: LIMITS.plannedCount.min, maximum: LIMITS.plannedCount.max, description: "Required items in the domain, one picket each." },
  actualCount: { type: "integer", minimum: 0, maximum: LIMITS.plannedCount.max, description: "Required items in place, at most plannedCount; the rest are gaps." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    sections: {
      type: "array", minItems: LIMITS.sections.min, maxItems: LIMITS.sections.max, description: "Fence sections clockwise around the plot from the back.",
      items: { type: "object", additionalProperties: false, properties: sectionProperties, required: ["label", "plannedCount", "actualCount"] },
    },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
  },
  required: ["sections", "valueLabel"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validSection(section, index) {
  const path = `sections[${index}]`;
  requireObject(section, path);
  requireKnownFields(section, path, sectionProperties);
  const plannedCount = requiredNumber(section.plannedCount, `${path}.plannedCount`, { ...LIMITS.plannedCount, integer: true });
  return {
    label: requiredText(section.label, `${path}.label`, { max: LIMITS.label }),
    plannedCount,
    actualCount: requiredNumber(section.actualCount, `${path}.actualCount`, { min: 0, max: plannedCount, integer: true }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const sections = requireList(value.sections, "sections", { ...LIMITS.sections, noun: "sections" }).map(validSection);
  requireDistinctText(sections.map((section) => section.label), "section labels");
  const counts = sections.map((section) => section.plannedCount), longest = Math.max(...counts);
  const others = counts.reduce((sum, count) => sum + count, 0) - longest;
  if (longest > LIMITS.longestShare * others) throw new TypeError(`The largest plannedCount (${longest}) must be at most ${LIMITS.longestShare * 100}% of the other sections' plannedCounts together (${others}) so the fence closes around a plot`);
  return { ...presentationText(value), sections, valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }) };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPerimeterFence(parameters, measureText, options, localize);
  return { body: React.createElement(PerimeterFenceBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
