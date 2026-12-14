import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requiredText,
  requiredExactText,
} from "svgdiagram-ai/kit";
import {
  Body,
  layout,
} from "./anatomy-linked-context-window-expanded-detail.jsx";
export const id = "anatomy-linked-context-window-expanded-detail";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const object = (properties) => ({
  type: "object",
  additionalProperties: false,
  properties,
  required: Object.keys(properties),
});
const list = (items, minItems, maxItems) => ({
  type: "array",
  items,
  minItems,
  maxItems,
});
const sectionProperties = { id: text(20), title: text(24) };
const entryProperties = { title: text(24), description: text(48) };
const properties = {
  itemLabel: text(24),
  selectedLabel: text(24),
  sections: list(object(sectionProperties), 2, 5),
  selectedId: text(20),
  entries: list(object(entryProperties), 2, 4),
  relation: text(80),
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties },
  required: Object.keys(properties),
};
export const options = {
  ...Object.fromEntries(
    ["cardShape", "cardFill", "borderWeight", "finish", "typography"].map(
      (key) => [key, DESIGN_STYLE_OPTIONS[key]],
    ),
  ),
  accent: { type: "color", label: "Accent", optional: true },
};
export const systemInstruction = `Show a compact ordered overview with one exact supplied section expanded into an attached detail field. Give itemLabel up to 24 naming the overview and selectedLabel up to 24 naming its detail view. Give two to five sections with unique opaque id up to 20 and title up to 24. Give selectedId up to 20 exactly naming one section. Give two to four entries each title up to 24 and description up to 48, all explicitly about that selected section. Give relation up to 80 explaining the selection. Preserve overview order and exact selected identity; do not invent details or imply a before/after change. Never invent dates, amounts, evidence, commitments or successful outcomes. Preserve source identities, membership and supplied order. Identify fictional examples in subtext. ${presentationInstruction("that names the relationship")}`;
function record(value, field, properties) {
  requireKnownFields(value, field, properties);
  return Object.fromEntries(
    Object.entries(properties).map(([key, schema]) => [
      key,
      ["id", "group", "from", "to", "owner", "stage"].includes(key)
        ? requiredExactText(value[key], `${field}.${key}`, {
            max: schema.maxLength,
          })
        : requiredText(value[key], `${field}.${key}`, {
            max: schema.maxLength,
          }),
    ]),
  );
}
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.sections, "sections", {
    min: 2,
    max: 5,
    noun: "overview sections",
  });
  const sections = value.sections.map((r, i) =>
    record(r, `sections[${i}]`, sectionProperties),
  );
  if (new Set(sections.map((s) => s.id)).size !== sections.length)
    throw new TypeError("Section ids must differ");
  const selectedId = requiredExactText(value.selectedId, "selectedId", {
    max: 20,
  });
  if (!sections.some((s) => s.id === selectedId))
    throw new TypeError(
      "Selected identity must name an exact supplied section",
    );
  requireList(value.entries, "entries", {
    min: 2,
    max: 4,
    noun: "selected-section detail entries",
  });
  const entries = value.entries.map((r, i) =>
    record(r, `entries[${i}]`, entryProperties),
  );
  return {
    ...presentationText(value),
    sections,
    selectedId,
    entries,
    itemLabel: requiredText(value.itemLabel, "itemLabel", { max: 24 }),
    selectedLabel: requiredText(value.selectedLabel, "selectedLabel", {
      max: 24,
    }),
    relation: requiredText(value.relation, "relation", { max: 80 }),
  };
}
export function render(parameters, { measureText, options }) {
  const measured = layout(parameters, measureText, options);
  return {
    body: React.createElement(Body, { layout: measured, parameters, options }),
    width: measured.width,
    height: measured.height,
    text: presentationText(parameters),
  };
}
export default {
  id,
  responseSchema,
  systemInstruction,
  options,
  validate,
  render,
};
