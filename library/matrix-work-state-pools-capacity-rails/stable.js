import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireKnownFields,
  requireList,
  requiredText,
  requiredExactText,
  requireDistinctText,
  requiredNumber,
} from "svgdiagram-ai/kit";
import {
  layoutDiagram,
  DiagramBody,
} from "./matrix-work-state-pools-capacity-rails.jsx";
export const id = "matrix-work-state-pools-capacity-rails";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const identity = text(24);
export const systemInstruction =
  "Show three or four named current work-state pools with explicit task-slot capacity rails. Supply capacityLabel up to 24 characters naming the WIP limit role. Every group has internal id up to 24 characters, name up to 22 characters and integer capacity from 1 to 10 task slots. Supply three to twelve cards each with exact group reference, title up to 24 characters and description up to 48 characters. Every group owns at most six cards and may be empty. Cards are current supplied work, not predicted completion. Occupied slots derive from actual card count; work beyond supplied capacity stays visible in overflow color rather than being removed or rejected. Preserve group and card order. Suitable for service queues, editorial work and project delivery. " +
  presentationInstruction("that names the work-state view");
const groupProperties = {
    id: identity,
    name: text(22),
    capacity: { type: "integer", minimum: 1, maximum: 10 },
  },
  cardProperties = { group: identity, title: text(24), description: text(48) };
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    capacityLabel: text(24),
    groups: {
      type: "array",
      minItems: 3,
      maxItems: 4,
      items: {
        type: "object",
        additionalProperties: false,
        properties: groupProperties,
        required: ["id", "name", "capacity"],
      },
    },
    cards: {
      type: "array",
      minItems: 3,
      maxItems: 12,
      items: {
        type: "object",
        additionalProperties: false,
        properties: cardProperties,
        required: ["group", "title", "description"],
      },
    },
  },
  required: ["capacityLabel", "groups", "cards"],
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const groups = requireList(value.groups, "groups", {
    min: 3,
    max: 4,
    noun: "work-state pools",
  }).map((g, i) => {
    requireKnownFields(g, `groups[${i}]`, groupProperties);
    return {
      id: requiredExactText(g.id, `groups[${i}].id`, { max: 24 }),
      name: requiredText(g.name, `groups[${i}].name`, { max: 22 }),
      capacity: requiredNumber(g.capacity, `groups[${i}].capacity`, {
        min: 1,
        max: 10,
        integer: true,
      }),
    };
  });
  if (new Set(groups.map((g) => g.id)).size !== groups.length)
    throw new TypeError("Work-state identities must be distinct");
  requireDistinctText(
    groups.map((g) => g.name),
    "Work-state names",
  );
  const cards = requireList(value.cards, "cards", {
    min: 3,
    max: 12,
    noun: "work cards",
  }).map((c, i) => {
    requireKnownFields(c, `cards[${i}]`, cardProperties);
    const group = requiredExactText(c.group, `cards[${i}].group`, { max: 24 });
    if (!groups.some((g) => g.id === group))
      throw new TypeError(
        "Work card must reference an exact supplied work state",
      );
    return {
      group,
      title: requiredText(c.title, `cards[${i}].title`, { max: 24 }),
      description: requiredText(c.description, `cards[${i}].description`, {
        max: 48,
      }),
    };
  });
  for (const g of groups) {
    const owned = cards.filter((c) => c.group === g.id);
    if (owned.length > 6)
      throw new TypeError("Every work state supports at most six cards");
    requireDistinctText(
      owned.map((c) => c.title),
      "Work card titles within a state",
    );
  }
  return {
    ...presentationText(value),
    capacityLabel: requiredText(value.capacityLabel, "capacityLabel", {
      max: 24,
    }),
    groups,
    cards,
  };
}
export function render(parameters, { measureText }) {
  const layout = layoutDiagram(parameters, measureText);
  return {
    body: React.createElement(DiagramBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}
export default { id, systemInstruction, responseSchema, validate, render };
