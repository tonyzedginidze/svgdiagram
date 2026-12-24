import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  DESIGN_STYLE_OPTIONS,
  presentationText,
  presentationInstruction,
  requireObject,
  requireList,
  requireKnownFields,
  requireAllOrNone,
  requireDistinctText,
  requiredText,
  requiredExactText,
  optionalText,
  optionalUnit,
  requiredNumber,
} from "svgdiagram-ai/kit";
import {
  layoutPriceLadder,
  PriceLadderBody,
} from "./chart-price-ladder-shared-scale-brand-columns.jsx";

const LIMITS = Object.freeze({
  valueLabel: 24,
  prefix: 3,
  suffix: 12,
  groupName: 32,
  entryName: 32,
  tierName: 16,
  zoneName: 16,
  groups: { min: 2, max: 5 },
  entries: { min: 4, max: 20 },
  perGroup: 8,
  zones: { min: 1, max: 4 },
  // A zone covers at least this share of the range from the lowest to the highest price or zone bound, so its band and
  // bracket stay visible on the shared scale.
  zoneShare: 20,
});

export const id = "chart-price-ladder-shared-scale-brand-columns";
export const systemInstruction = `Show a price ladder: offers from two to five sellers, brands, providers or channels, each placed at its exact price on its own column against one shared vertical price scale, so the reader compares price points and gaps across the lineups at a glance. It suits competitor product lineups, plan tiers across vendors, service packages from several agencies, insurance tiers across providers, or one product's prices across sales channels. valueLabel names the measure in 1–${LIMITS.valueLabel} characters, such as List price or Monthly fee. Optional prefix (1–${LIMITS.prefix} characters, such as $) and suffix (1–${LIMITS.suffix} characters, such as /mo or EUR) give the one common currency or unit of every price; omit them when the request gives none. groups lists ${LIMITS.groups.min}–${LIMITS.groups.max} distinct column names of 1–${LIMITS.groupName} characters in the order to read them. entries lists ${LIMITS.entries.min}–${LIMITS.entries.max} offers, at least one and at most ${LIMITS.perGroup} per group, each with name of 1–${LIMITS.entryName} characters (distinct within its group), group (the exact name of one group) and price (a finite nonnegative number in the common unit). Equal prices are valid and stay equal. Give tierName (1–${LIMITS.tierName} characters, such as Good, Better, Best or the seller's own tier name) for every entry or for none, only when the request names each offer's tier; never derive it from the zones or from the price. Optional zones lists ${LIMITS.zones.min}–${LIMITS.zones.max} named price ranges in ascending, non-overlapping order, each with name of 1–${LIMITS.zoneName} characters and nonnegative start below end, shaded across every column; give zones only when the request states each range's bounds, never ranges you choose yourself, and each zone must cover at least a ${LIMITS.zoneShare}th of the range from the lowest to the highest price or zone bound. Give highlight with the exact name of one group only when the request focuses on one seller, such as its own lineup; otherwise omit it. Prices and bounds come only from the request; never invent or round prices, ranges, tiers or sellers. ${presentationInstruction("that names the lineup being compared")}`;

const ENTRY_PROPERTIES = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.entryName },
  group: { type: "string", minLength: 1, maxLength: LIMITS.groupName },
  price: { type: "number", minimum: 0 },
  tierName: { type: "string", minLength: 1, maxLength: LIMITS.tierName },
};
const ZONE_PROPERTIES = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.zoneName },
  start: { type: "number", minimum: 0 },
  end: { type: "number", minimum: 0 },
};
const GROUP_PROPERTIES = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.groupName },
};
const HIGHLIGHT_PROPERTIES = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.groupName },
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    groups: {
      type: "array",
      minItems: LIMITS.groups.min,
      maxItems: LIMITS.groups.max,
      items: {
        type: "object",
        properties: GROUP_PROPERTIES,
        required: ["name"],
        additionalProperties: false,
      },
    },
    entries: {
      type: "array",
      minItems: LIMITS.entries.min,
      maxItems: LIMITS.entries.max,
      items: {
        type: "object",
        properties: ENTRY_PROPERTIES,
        required: ["name", "group", "price"],
        additionalProperties: false,
      },
    },
    zones: {
      type: "array",
      minItems: LIMITS.zones.min,
      maxItems: LIMITS.zones.max,
      items: {
        type: "object",
        properties: ZONE_PROPERTIES,
        required: ["name", "start", "end"],
        additionalProperties: false,
      },
    },
    highlight: {
      type: "object",
      properties: HIGHLIGHT_PROPERTIES,
      required: ["name"],
      additionalProperties: false,
    },
  },
  required: ["valueLabel", "groups", "entries"],
};

export const options = {
  ...Object.fromEntries(
    ["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]),
  ),
  accent: { type: "color", label: "Accent", optional: true },
};

function validGroups(value) {
  requireList(value, "groups", { ...LIMITS.groups, noun: "groups" });
  const groups = value.map((group, i) => {
    requireKnownFields(group, `groups[${i}]`, GROUP_PROPERTIES);
    return {
      name: requiredExactText(group.name, `groups[${i}].name`, {
        max: LIMITS.groupName,
      }),
    };
  });
  requireDistinctText(
    groups.map((group) => group.name),
    "groups[].name",
  );
  return groups;
}

function validEntries(value, groups) {
  requireList(value, "entries", { ...LIMITS.entries, noun: "offers" });
  const names = groups.map((group) => group.name);
  const entries = value.map((entry, i) => {
    requireKnownFields(entry, `entries[${i}]`, ENTRY_PROPERTIES);
    const group = requiredExactText(entry.group, `entries[${i}].group`, {
      max: LIMITS.groupName,
    });
    if (!names.includes(group)) {
      throw new TypeError(
        `entries[${i}].group must be the exact name of one group: ${names.join(", ")}`,
      );
    }
    const tierName = optionalText(entry.tierName, `entries[${i}].tierName`, {
      max: LIMITS.tierName,
    });
    return {
      name: requiredText(entry.name, `entries[${i}].name`, {
        max: LIMITS.entryName,
      }),
      group,
      price: requiredNumber(entry.price, `entries[${i}].price`, { min: 0 }),
      ...(tierName !== undefined && { tierName }),
    };
  });
  requireAllOrNone(
    entries,
    "tierName",
    "Give tierName for every entry or for none",
  );
  for (const name of names) {
    const members = entries.filter((entry) => entry.group === name);
    if (!members.length) {
      throw new TypeError(`Group ${JSON.stringify(name)} needs at least one entry`);
    }
    if (members.length > LIMITS.perGroup) {
      throw new TypeError(
        `Group ${JSON.stringify(name)} has ${members.length} entries; give at most ${LIMITS.perGroup}`,
      );
    }
    requireDistinctText(
      members.map((entry) => entry.name),
      `entries[].name in group ${JSON.stringify(name)}`,
    );
  }
  return entries;
}

function validZones(value) {
  if (value === undefined) return undefined;
  requireList(value, "zones", { ...LIMITS.zones, noun: "price zones" });
  const zones = value.map((zone, i) => {
    requireKnownFields(zone, `zones[${i}]`, ZONE_PROPERTIES);
    const start = requiredNumber(zone.start, `zones[${i}].start`, { min: 0 }),
      end = requiredNumber(zone.end, `zones[${i}].end`, { min: 0 });
    if (!(start < end)) {
      throw new TypeError(`zones[${i}].start must be below its end`);
    }
    return {
      name: requiredText(zone.name, `zones[${i}].name`, { max: LIMITS.zoneName }),
      start,
      end,
    };
  });
  zones.slice(1).forEach((zone, i) => {
    if (zone.start < zones[i].end) {
      throw new TypeError(
        `zones[${i + 1}] must start at or above the end of zones[${i}]; list zones in ascending, non-overlapping order`,
      );
    }
  });
  requireDistinctText(
    zones.map((zone) => zone.name),
    "zones[].name",
  );
  return zones;
}

// Prices and bounds are nonnegative, so every difference here is finite.
function requireVisibleZones(zones, entries) {
  const values = [
    ...entries.map((entry) => entry.price),
    ...zones.flatMap((zone) => [zone.start, zone.end]),
  ];
  const range = Math.max(...values) - Math.min(...values);
  zones.forEach((zone, i) => {
    if ((zone.end - zone.start) * LIMITS.zoneShare < range) {
      throw new TypeError(
        `zones[${i}] covers less than a ${LIMITS.zoneShare}th of the range from the lowest to the highest price or zone bound, too narrow to see; merge it with a neighboring zone or leave zones out`,
      );
    }
  });
}

function validHighlight(value, groups) {
  if (value === undefined) return undefined;
  requireKnownFields(value, "highlight", HIGHLIGHT_PROPERTIES);
  const name = requiredExactText(value.name, "highlight.name", {
    max: LIMITS.groupName,
  });
  if (!groups.some((group) => group.name === name)) {
    throw new TypeError(
      `highlight.name must be the exact name of one group: ${groups.map((group) => group.name).join(", ")}`,
    );
  }
  return { name };
}

export function validate(value) {
  requireObject(value, "parameters");
  const groups = validGroups(value.groups),
    entries = validEntries(value.entries, groups),
    zones = validZones(value.zones),
    highlight = validHighlight(value.highlight, groups),
    prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix }),
    suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  if (zones) requireVisibleZones(zones, entries);
  return {
    ...presentationText(value),
    valueLabel: requiredText(value.valueLabel, "valueLabel", {
      max: LIMITS.valueLabel,
    }),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
    groups,
    entries,
    ...(zones && { zones }),
    ...(highlight && { highlight }),
  };
}

export function render({ title, subtext, ...value }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPriceLadder(value, measureText, options, localize);
  return {
    body: React.createElement(PriceLadderBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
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
