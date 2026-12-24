import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, decimalIntegerGrid, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ChipStackZonesBody, layoutChipStackZones } from "./chart-isometric-chip-stacks-bet-zones.jsx";

export const id = "chart-isometric-chip-stacks-bet-zones";

const LIMITS = Object.freeze({
  groups: { min: 2, max: 4 }, allocations: { min: 3, max: 9 }, levels: 3, chips: 16,
  name: 20, label: 22, levelLabel: 16, levelName: 14, prefix: 3, suffix: 8, unitValue: 1e9,
});

export const systemInstruction = `Show how one budget or fund is placed across a few named zones as stacks of poker chips standing on a felt table divided into those zones: one chip per stated unit of each amount, so stack height is the amount to scale, chip colour giving the allocation's risk level, and each zone's total and share derived on the table's edge. Use for an innovation portfolio split core, adjacent and transformational, a venture fund by stage, a marketing test budget by channel, or R&D spend by horizon.
Give the supplied currency prefix (up to ${LIMITS.prefix} characters, such as $ or €) and the common magnitude suffix (up to ${LIMITS.suffix} characters, such as M or k) when applicable, and unitValue, the amount one chip stands for in that magnitude, chosen so every amount is a whole number of chips from 1 to ${LIMITS.chips}: amounts 3, 2.5 and 0.75 with unitValue 0.25 draw 12, 10 and 3 chips.
Give levelLabel (1 to ${LIMITS.levelLabel} characters) naming what the chip colours rate, such as Risk, and exactly ${LIMITS.levels} levelNames from lowest to highest (1 to ${LIMITS.levelName} characters each), such as Low, Medium and High.
Give ${LIMITS.groups.min} to ${LIMITS.groups.max} groups in the request's order, each with a name of 1 to ${LIMITS.name} characters; a group with no allocations stays and shows zero.
Give ${LIMITS.allocations.min} to ${LIMITS.allocations.max} allocations, each with a label of 1 to ${LIMITS.label} characters, its exact group name, its exact level name, and value, the supplied amount in the stated magnitude. Use only supplied amounts and risk levels; never invent, estimate or round them, and never infer a risk level the request does not give.
${presentationInstruction("that names the budget or fund being placed")}`;

const groupProperties = { name: { type: "string", minLength: 1, maxLength: LIMITS.name } };
const allocationProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  group: { type: "string", minLength: 1, maxLength: LIMITS.name },
  level: { type: "string", minLength: 1, maxLength: LIMITS.levelName },
  value: { type: "number", exclusiveMinimum: 0, description: "Amount in the stated magnitude; a whole number of unitValue chips, one chip drawn per unit." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", maxLength: LIMITS.prefix },
    suffix: { type: "string", maxLength: LIMITS.suffix },
    unitValue: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.unitValue, description: "Amount one chip stands for, in the same magnitude as the values." },
    levelLabel: { type: "string", minLength: 1, maxLength: LIMITS.levelLabel },
    levelNames: { type: "array", minItems: LIMITS.levels, maxItems: LIMITS.levels, items: { type: "string", minLength: 1, maxLength: LIMITS.levelName } },
    groups: { type: "array", minItems: LIMITS.groups.min, maxItems: LIMITS.groups.max, items: { type: "object", additionalProperties: false, properties: groupProperties, required: ["name"] } },
    allocations: {
      type: "array", minItems: LIMITS.allocations.min, maxItems: LIMITS.allocations.max,
      items: { type: "object", additionalProperties: false, properties: allocationProperties, required: ["label", "group", "level", "value"] },
    },
  },
  required: ["unitValue", "levelLabel", "levelNames", "groups", "allocations"],
};

export const options = {
  accent: { type: "color", label: "Table accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

// Whole chips per allocation: each amount divided exactly by the unit on one decimal grid, so 0.3 / 0.1 is 3.
function chipCounts(unitValue, allocations) {
  const [unit, ...amounts] = decimalIntegerGrid([unitValue, ...allocations.map((allocation) => allocation.value)]).values;
  return amounts.map((amount, index) => {
    const path = `allocations[${index}].value`;
    if (amount % unit !== 0n) throw new TypeError(`${path} must be a whole number of unitValue chips`);
    const chips = amount / unit;
    if (chips < 1n || chips > BigInt(LIMITS.chips)) throw new TypeError(`${path} must be 1 to ${LIMITS.chips} chips of unitValue`);
    return Number(chips);
  });
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const unitValue = requiredNumber(value.unitValue, "unitValue", { min: 0, max: LIMITS.unitValue });
  if (unitValue <= 0) throw new TypeError("unitValue must be above 0");
  const levelLabel = requiredText(value.levelLabel, "levelLabel", { max: LIMITS.levelLabel });
  const levelNames = requireList(value.levelNames, "levelNames", { min: LIMITS.levels, max: LIMITS.levels, noun: "level names" })
    .map((name, index) => requiredExactText(name, `levelNames[${index}]`, { max: LIMITS.levelName }));
  requireDistinctText(levelNames, "level names");
  const groups = requireList(value.groups, "groups", { ...LIMITS.groups, noun: "groups" }).map((group, index) => {
    const path = `groups[${index}]`;
    requireObject(group, path);
    requireKnownFields(group, path, groupProperties);
    return { name: requiredExactText(group.name, `${path}.name`, { max: LIMITS.name }) };
  });
  const names = groups.map((group) => group.name);
  requireDistinctText(names, "group names");
  const allocations = requireList(value.allocations, "allocations", { ...LIMITS.allocations, noun: "allocations" }).map((allocation, index) => {
    const path = `allocations[${index}]`;
    requireObject(allocation, path);
    requireKnownFields(allocation, path, allocationProperties);
    const group = requiredExactText(allocation.group, `${path}.group`, { max: LIMITS.name });
    if (!names.includes(group)) throw new TypeError(`${path}.group must name a supplied group`);
    const level = requiredExactText(allocation.level, `${path}.level`, { max: LIMITS.levelName });
    if (!levelNames.includes(level)) throw new TypeError(`${path}.level must name one of the levelNames`);
    const amount = requiredNumber(allocation.value, `${path}.value`, { min: 0 });
    if (amount <= 0) throw new TypeError(`${path}.value must be above 0`);
    return { label: requiredText(allocation.label, `${path}.label`, { max: LIMITS.label }), group, level, value: amount };
  });
  requireDistinctText(allocations.map((allocation) => allocation.label), "allocation labels");
  chipCounts(unitValue, allocations);
  return {
    ...presentationText(value), ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }),
    unitValue, levelLabel, levelNames, groups, allocations,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const chips = chipCounts(parameters.unitValue, parameters.allocations);
  const allocations = parameters.allocations.map((allocation, index) => ({ ...allocation, chips: chips[index] }));
  const layout = layoutChipStackZones({ ...parameters, allocations }, measureText, options, localize);
  return { body: React.createElement(ChipStackZonesBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
