import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { ChairRingBody, layoutChairRing } from "./framework-chair-ring-slots-contenders.jsx";

export const id = "framework-chair-ring-slots-contenders";

// The ring holds three to eight chairs; every surplus token stands in its own gap between two chairs, so the surplus
// never exceeds the chair count.
const LIMITS = Object.freeze({ capacity: { min: 3, max: 8 }, contenders: { min: 4, max: 12 }, name: 20, heading: 24 });

export const systemInstruction = `Show a fixed number of slots and the named contenders competing for them as a game of musical chairs: an isometric ring of solid chairs, one per slot, with one token per contender. The first contenders sit on the chairs and the rest are left standing on the walking loop, with the counts of slots, contenders and the derived shortfall beside the ring. Use for candidates for open roles in a reorganisation, products competing for shelf space, projects for budget slots, teams for launch windows, vendors for a shortlist.
capacity is the number of available slots, a whole number from ${LIMITS.capacity.min} to ${LIMITS.capacity.max}, taken from the request.
capacityLabel (1 to ${LIMITS.heading} characters) names what a slot is, such as Team lead roles or Shelf facings. contenderLabel (1 to ${LIMITS.heading} characters) names who competes, such as Candidates or SKUs. excessLabel (1 to ${LIMITS.heading} characters) names those left without a slot, such as Without a role or Delisted.
contenders lists ${LIMITS.contenders.min} to ${LIMITS.contenders.max} exact names (1 to ${LIMITS.name} characters each, all different): more than capacity and at most twice capacity. List first, in the request's order, the contenders the request says take a slot, exactly capacity of them, then the ones it says are left out. Never invent names, slot counts or who gets a slot.
${presentationInstruction("that names the slots and the contest for them")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    capacity: { type: "integer", minimum: LIMITS.capacity.min, maximum: LIMITS.capacity.max },
    capacityLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    contenderLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    excessLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    contenders: { type: "array", minItems: LIMITS.contenders.min, maxItems: LIMITS.contenders.max, items: { type: "string", minLength: 1, maxLength: LIMITS.name } },
  },
  required: ["capacity", "capacityLabel", "contenderLabel", "excessLabel", "contenders"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const capacity = requiredNumber(value.capacity, "capacity", { ...LIMITS.capacity, integer: true });
  const contenders = requireList(value.contenders, "contenders", { ...LIMITS.contenders, noun: "contenders" })
    .map((name, index) => requiredText(name, `contenders[${index}]`, { max: LIMITS.name }));
  requireDistinctText(contenders, "contenders");
  if (contenders.length <= capacity) throw new TypeError(`contenders must outnumber capacity (${capacity}): someone is left standing`);
  if (contenders.length > capacity * 2) throw new TypeError(`contenders must number at most twice capacity (${capacity * 2}): each one left standing needs its own gap between two chairs`);
  return {
    ...presentationText(value),
    capacity,
    capacityLabel: requiredText(value.capacityLabel, "capacityLabel", { max: LIMITS.heading }),
    contenderLabel: requiredText(value.contenderLabel, "contenderLabel", { max: LIMITS.heading }),
    excessLabel: requiredText(value.excessLabel, "excessLabel", { max: LIMITS.heading }),
    contenders,
  };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutChairRing(parameters, measureText, options);
  return { body: React.createElement(ChairRingBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
