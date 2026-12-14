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
  requireDistinctText,
} from "svgdiagram-ai/kit";
import {
  layoutDiagram,
  DiagramBody,
} from "./framework-quarter-ring-opposed-group-brackets.jsx";

export const id = "framework-quarter-ring-opposed-group-brackets";

const properties = {
  center: {
    type: "string",
    minLength: 1,
    maxLength: 24,
  },
  groups: {
    type: "array",
    minItems: 2,
    maxItems: 2,
    items: {
      type: "object",
      additionalProperties: false,
      properties: {
        name: {
          type: "string",
          minLength: 1,
          maxLength: 20,
        },
      },
      required: ["name"],
    },
  },
  entries: {
    type: "array",
    minItems: 4,
    maxItems: 4,
    items: {
      type: "object",
      additionalProperties: false,
      properties: {
        group: {
          type: "string",
          minLength: 1,
          maxLength: 20,
        },
        label: {
          type: "string",
          minLength: 1,
          maxLength: 22,
        },
        description: {
          type: "string",
          minLength: 1,
          maxLength: 42,
        },
      },
      required: ["group", "label", "description"],
    },
  },
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties },
  required: ["center", "groups", "entries"],
};
export const systemInstruction =
  "Show one shared center of 1\u201324 characters and exactly two named groups of 1\u201320. Each group owns exactly two perspectives, for four entries total. Each entry has an exact group name of 1\u201320 characters, label 1\u201322 and description 1\u201342 characters. Two opposed brackets span group membership. Preserve supplied grouping and entry order within group. Equal quarter areas do not mean amounts, priority or sequence. Never invent metrics or completion." +
  " " +
  presentationInstruction("that names the subject");
export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Composition accent", optional: true },
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const groups = requireList(value.groups, "groups", {
    min: 2,
    max: 2,
    noun: "perspective groups",
  }).map((group, index) => {
    requireKnownFields(
      group,
      `groups[${index}]`,
      properties.groups.items.properties,
    );
    return {
      name: requiredText(group.name, `groups[${index}].name`, { max: 20 }),
    };
  });
  requireDistinctText(
    groups.map((group) => group.name),
    "group names",
  );
  const entries = requireList(value.entries, "entries", {
    min: 4,
    max: 4,
    noun: "paired perspectives",
  }).map((entry, index) => {
    const field = `entries[${index}]`;
    requireKnownFields(entry, field, properties.entries.items.properties);
    return {
      group: requiredExactText(entry.group, `${field}.group`, { max: 20 }),
      label: requiredText(entry.label, `${field}.label`, { max: 22 }),
      description: requiredText(entry.description, `${field}.description`, {
        max: 42,
      }),
    };
  });
  if (
    entries.some((entry) => !groups.some((group) => group.name === entry.group))
  )
    throw new TypeError("Entry group must exactly match a supplied group name");
  if (
    groups.some(
      (group) =>
        entries.filter((entry) => entry.group === group.name).length !== 2,
    )
  )
    throw new TypeError("Each perspective group owns exactly two fields");
  return {
    ...presentationText(value),
    center: requiredText(value.center, "center", { max: 24 }),
    groups,
    entries,
  };
}
export function render(parameters, { measureText, options }) {
  const layout = layoutDiagram(parameters, measureText, options);
  return {
    body: React.createElement(DiagramBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}
export default {
  id,
  systemInstruction,
  responseSchema,
  options,
  validate,
  render,
};
