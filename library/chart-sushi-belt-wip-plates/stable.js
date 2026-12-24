import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList, requireObject, requiredNumber,
} from "svgdiagram-ai/kit";
import { SushiBeltBody, layoutSushiBelt } from "./chart-sushi-belt-wip-plates.jsx";

export const id = "chart-sushi-belt-wip-plates";

const LIMITS = Object.freeze({ capacity: { min: 4, max: 20 }, threshold: { min: 1, max: 365 }, age: { min: 0, max: 999 }, completed: { min: 0, max: 24 } });

export const systemInstruction = `Show the work in progress of one board, team or queue against its WIP limit as a conveyor-belt sushi counter: the belt holds one plate slot per unit of the WIP limit, each item in progress rides it as one plate shaded by its days in progress, plates past the stale threshold turn rose, open slots stay visible, and the items finished today stand as a stack of empty plates at the end of the counter. Use for support tickets on a team's board, pull requests awaiting review, insurance claims with one adjuster, repair orders in a workshop, or candidates in an interview loop.
Give capacity, the supplied WIP limit as a whole number from ${LIMITS.capacity.min} to ${LIMITS.capacity.max}; threshold, the supplied whole number of days in progress after which an item counts as stale, from ${LIMITS.threshold.min} to ${LIMITS.threshold.max}; ages, one entry per item currently in progress in the request's order, each its supplied whole days in progress from ${LIMITS.age.min} to ${LIMITS.age.max}, with at most capacity entries; and completed, the supplied whole number of items finished today, from ${LIMITS.completed.min} to ${LIMITS.completed.max}. Use only supplied numbers; never invent, round or rescale them. The diagram derives slots filled, the stale count and the average age, so never add them.
${presentationInstruction("that names the board and how much of its work in progress is going stale")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    capacity: { type: "integer", minimum: LIMITS.capacity.min, maximum: LIMITS.capacity.max, description: "Supplied WIP limit: the number of plate slots on the belt." },
    threshold: { type: "integer", minimum: LIMITS.threshold.min, maximum: LIMITS.threshold.max, description: "Supplied whole days in progress after which an item counts as stale." },
    ages: {
      type: "array", minItems: 0, maxItems: LIMITS.capacity.max, description: "Supplied whole days in progress of each item currently in progress, one plate each, at most capacity entries.",
      items: { type: "integer", minimum: LIMITS.age.min, maximum: LIMITS.age.max },
    },
    completed: { type: "integer", minimum: LIMITS.completed.min, maximum: LIMITS.completed.max, description: "Supplied whole number of items finished today, one empty plate each." },
  },
  required: ["capacity", "threshold", "ages", "completed"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Plate color", optional: true },
};

export function validate(value) {
  requireKnownFields(requireObject(value, "parameters"), "parameters", responseSchema.properties);
  const capacity = requiredNumber(value.capacity, "capacity", { ...LIMITS.capacity, integer: true });
  const threshold = requiredNumber(value.threshold, "threshold", { ...LIMITS.threshold, integer: true });
  const ages = requireList(value.ages, "ages", { min: 0, max: capacity, noun: "items in progress, at most the WIP limit" })
    .map((age, index) => requiredNumber(age, `ages[${index}]`, { ...LIMITS.age, integer: true }));
  const completed = requiredNumber(value.completed, "completed", { ...LIMITS.completed, integer: true });
  return { ...presentationText(value), capacity, threshold, ages, completed };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSushiBelt(parameters, measureText, options, localize);
  return { body: React.createElement(SushiBeltBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
