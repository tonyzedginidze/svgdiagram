import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, sumAmounts, countedFishboneInstruction, countedFishboneSchema, presentationInstruction, validCountedFishbone,
} from "svgdiagram-ai/kit";
import { CellBladesBody, layoutCellBlades } from "./fishbone-cell-blades.jsx";

export const id = "fishbone-cell-blades";

const LIMITS = Object.freeze({
  categories: { min: 2, max: 6 }, causesPerCategory: { min: 1, max: 5 }, causes: { min: 2, max: 24 },
  effect: 36, description: 56, unit: 20, name: 22, label: 28, count: { min: 1, max: 1000000 },
});

export const systemInstruction = `${countedFishboneInstruction("of leaning blades: one effect at the head, each category a blade leaning back from the spine whose area is its total, divided into one organic cell per cause whose area is its count. The smallest category total is at least an eighth of the largest", LIMITS)}
${presentationInstruction("that names the effect being explained")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...countedFishboneSchema(LIMITS) },
  required: ["effect", "unit", "categories", "causes"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

// The narrowest blade that still divides into readable cells, as a share of the widest.
const SMALLEST_CATEGORY_SHARE = 1 / 8;

export function validate(value) {
  const validated = validCountedFishbone(value, LIMITS);
  const totals = validated.categories.map((category) => sumAmounts(validated.causes.filter((cause) => cause.category === category).map((cause) => cause.count)));
  if (Math.min(...totals) < Math.max(...totals) * SMALLEST_CATEGORY_SHARE) throw new TypeError("The smallest category total must be at least an eighth of the largest, or its blade is too narrow to divide into cells");
  return validated;
}

export function render({ title, subtext, effect, unit, categories, causes }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCellBlades({ effect, unit, categories, causes }, measureText, options, localize);
  return {
    body: React.createElement(CellBladesBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
