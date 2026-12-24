import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredExactText,
  requiredNumber,
  requiredText,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { HierarchicalDonutBreakdownBody, layoutHierarchicalDonutBreakdown } from "./chart-hierarchical-donut-breakdown.jsx";

export const id = "chart-hierarchical-donut-breakdown";

const LIMITS = Object.freeze({
  groups: [3, 5],
  segmentsPerGroup: [2, 4],
  totalLabel: 20,
  unit: 16,
  groupName: 20,
  groupDescription: 56,
  segmentLabel: 18,
});

export const systemInstruction = `Show a hierarchical part-to-whole breakdown as a top-center master donut chart branching via orthogonal rails into 3–5 aligned child breakdown donuts below, each with a color-keyed ledger card. It suits revenue by product line and tier, budget allocation by department and category, or spend breakdowns.
totalLabel names the derived grand total inside the master donut (up to ${LIMITS.totalLabel} characters, such as Total ARR). Optional unit names the common unit of all segment values (up to ${LIMITS.unit} characters, such as M USD or K).
groups holds ${LIMITS.groups[0]}–${LIMITS.groups[1]} parent categories from left to right. Each group has a distinct name (up to ${LIMITS.groupName} characters) and concise description (up to ${LIMITS.groupDescription} characters).
segments holds the child sub-segments (${LIMITS.segmentsPerGroup[0]}–${LIMITS.segmentsPerGroup[1]} per group). Each segment has group (matching one exact groups[].name), label (short sub-segment name, up to ${LIMITS.segmentLabel} characters), and value (a strictly positive finite number). Parent totals, grand total, and shares derive automatically from segment values; never invent numbers or totals. ${presentationInstruction("that names the breakdown or metric")}`;

const groupSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    name: { type: "string", minLength: 1, maxLength: LIMITS.groupName },
    description: { type: "string", minLength: 1, maxLength: LIMITS.groupDescription },
  },
  required: ["name", "description"],
};

const segmentSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    group: { type: "string", minLength: 1, maxLength: LIMITS.groupName },
    label: { type: "string", minLength: 1, maxLength: LIMITS.segmentLabel },
    value: { type: "number", exclusiveMinimum: 0 },
  },
  required: ["group", "label", "value"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    totalLabel: { type: "string", minLength: 1, maxLength: LIMITS.totalLabel },
    unit: { type: "string", maxLength: LIMITS.unit },
    groups: {
      type: "array",
      minItems: LIMITS.groups[0],
      maxItems: LIMITS.groups[1],
      items: groupSchema,
    },
    segments: {
      type: "array",
      minItems: LIMITS.groups[0] * LIMITS.segmentsPerGroup[0],
      maxItems: LIMITS.groups[1] * LIMITS.segmentsPerGroup[1],
      items: segmentSchema,
    },
  },
  required: ["totalLabel", "groups", "segments"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const totalLabel = requiredText(value.totalLabel, "totalLabel", { max: LIMITS.totalLabel });
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });

  const rawGroups = requireList(value.groups, "groups", {
    min: LIMITS.groups[0],
    max: LIMITS.groups[1],
    noun: "parent groups",
  });
  const groups = rawGroups.map((g, index) => {
    const field = `groups[${index}]`;
    requireObject(g, field);
    requireKnownFields(g, field, groupSchema.properties);
    return {
      name: requiredExactText(g.name, `${field}.name`, { max: LIMITS.groupName }),
      description: requiredText(g.description, `${field}.description`, { max: LIMITS.groupDescription }),
    };
  });
  requireDistinctText(groups.map((g) => g.name), "groups.name");
  const groupNames = new Set(groups.map((g) => g.name));

  const rawSegments = requireList(value.segments, "segments", {
    min: LIMITS.groups[0] * LIMITS.segmentsPerGroup[0],
    max: LIMITS.groups[1] * LIMITS.segmentsPerGroup[1],
    noun: "breakdown segments",
  });
  const byGroup = new Map(groups.map((g) => [g.name, []]));
  const segments = rawSegments.map((s, index) => {
    const field = `segments[${index}]`;
    requireObject(s, field);
    requireKnownFields(s, field, segmentSchema.properties);
    const group = requiredExactText(s.group, `${field}.group`, { max: LIMITS.groupName });
    if (!groupNames.has(group)) {
      throw new TypeError(`${field}.group (${JSON.stringify(group)}) must match an exact groups[].name`);
    }
    const seg = {
      group,
      label: requiredText(s.label, `${field}.label`, { max: LIMITS.segmentLabel }),
      value: requiredNumber(s.value, `${field}.value`, { positive: true }),
    };
    byGroup.get(group).push(seg);
    return seg;
  });

  for (const g of groups) {
    const list = byGroup.get(g.name);
    if (list.length < LIMITS.segmentsPerGroup[0] || list.length > LIMITS.segmentsPerGroup[1]) {
      throw new TypeError(
        `group ${JSON.stringify(g.name)} must have ${LIMITS.segmentsPerGroup[0]}–${LIMITS.segmentsPerGroup[1]} segments (got ${list.length})`,
      );
    }
    requireDistinctText(list.map((s) => s.label), `segments in ${JSON.stringify(g.name)}`);
    const subtotal = sumAmounts(list.map((s) => s.value));
    if (!Number.isFinite(subtotal) || subtotal <= 0) {
      throw new TypeError(`group ${JSON.stringify(g.name)} subtotal must be positive and finite`);
    }
  }
  const grandTotal = sumAmounts(segments.map((s) => s.value));
  if (!Number.isFinite(grandTotal) || grandTotal <= 0) {
    throw new TypeError("segments total must be positive and finite");
  }

  return {
    ...presentationText(value),
    totalLabel,
    ...(unit !== undefined ? { unit } : {}),
    groups,
    segments,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutHierarchicalDonutBreakdown(parameters, measureText, renderOptions, localize);
  return {
    body: React.createElement(HierarchicalDonutBreakdownBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
