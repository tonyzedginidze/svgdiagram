import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  labelComparisonKey,
  optionalText,
  presentationInstruction,
  presentationText,
  requireAllOrNone,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import {
  SpecificationTableBody,
  layoutSpecificationTable,
} from "./table-subject-header-key-value-specifications.jsx";

export const id = "table-subject-header-key-value-specifications";

const LIMITS = Object.freeze({
  subjectName: 40,
  subjectDescription: 100,
  label: 32,
  value: 48,
  group: 24,
  minRows: 4,
  maxRows: 12,
});

export const systemInstruction = `Show a structured specification sheet for one subject: a device, product, server, vehicle, model, or system with its key technical attributes and parameters.
Give subject.name up to 40 characters (the name or title of the subject), an optional subject.icon id, and an optional subject.description up to 100 characters. Give four to twelve specification rows, each with label up to 32 characters (the specification or attribute key) and value up to 48 characters (the exact measurement, capacity, model, or setting). Preserve supplied numbers, units, symbols, and formatting exactly as given in the request. Give an optional group of up to 24 characters on every row or on none, to organize contiguous specification rows under section group headings (such as Display, Performance, or Battery & Power). Preserve supplied row order and group membership. Omit absent optional fields; never give empty text or null. Never invent numbers, prices, dates, or measurements. Use a supported Tabler icon for the subject, or its thesvg-color logo (the -light variant when available) for a named product or technology. ${presentationInstruction("that names the subject")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    subject: {
      type: "object",
      properties: {
        name: { type: "string", minLength: 1, maxLength: LIMITS.subjectName },
        description: { type: "string", minLength: 1, maxLength: LIMITS.subjectDescription },
        icon: { type: "string", minLength: 1, maxLength: 64 },
      },
      required: ["name"],
    },
    rows: {
      type: "array",
      minItems: LIMITS.minRows,
      maxItems: LIMITS.maxRows,
      items: {
        type: "object",
        properties: {
          label: { type: "string", minLength: 1, maxLength: LIMITS.label },
          value: { type: "string", minLength: 1, maxLength: LIMITS.value },
          group: { type: "string", minLength: 1, maxLength: LIMITS.group },
        },
        required: ["label", "value"],
      },
    },
  },
  required: ["subject", "rows"],
};

const TABLE_OPTIONS = [
  "cardShape",
  "cardFill",
  "borderWeight",
  "shadow",
  "typography",
  "spacing",
  "finish",
  "iconShape",
  "iconSize",
  "iconPaint",
  "iconShell",
];

export const options = {
  ...Object.fromEntries(TABLE_OPTIONS.map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validSubject(subject) {
  requireObject(subject, "subject");
  const description = optionalText(subject.description, "subject.description", { max: LIMITS.subjectDescription });
  const icon = subject.icon !== undefined ? requiredIcon(subject.icon, "subject.icon") : undefined;
  return {
    name: requiredText(subject.name, "subject.name", { max: LIMITS.subjectName }),
    ...(description !== undefined && { description }),
    ...(icon !== undefined && { icon }),
  };
}

function validRow(row, index) {
  const field = `rows[${index}]`;
  requireObject(row, field);
  const group = optionalText(row.group, `${field}.group`, { max: LIMITS.group });
  return {
    label: requiredText(row.label, `${field}.label`, { max: LIMITS.label }),
    value: requiredText(row.value, `${field}.value`, { max: LIMITS.value }),
    ...(group !== undefined && { group }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.rows, "rows", { min: LIMITS.minRows, max: LIMITS.maxRows, noun: "specification rows" });
  requireAllOrNone(value.rows, "group", "rows");
  const subject = validSubject(value.subject);
  const rows = value.rows.map(validRow);
  const groups = new Set();
  let previousGroup;
  for (const row of rows) {
    if (row.group === undefined || row.group === previousGroup) continue;
    const key = labelComparisonKey(row.group);
    if (groups.has(key)) throw new TypeError("Group names must be distinct and each group’s rows contiguous; preserve the supplied row order");
    groups.add(key);
    previousGroup = row.group;
  }
  return {
    ...presentationText(value),
    subject,
    rows,
  };
}

export function render({ title, subtext, subject, rows }, { measureText, options }) {
  const layout = layoutSpecificationTable({ subject, rows }, measureText, options);
  return {
    body: React.createElement(SpecificationTableBody, { subject, rows, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
