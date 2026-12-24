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
  requirePercentageTotal,
  requiredExactText,
  requiredNumber,
  requiredText,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { TreemapPlatformsBody, layoutTreemapPlatforms } from "./chart-isometric-treemap-group-platforms-area-exact-tiles.jsx";

const GROUPS = Object.freeze({ min: 2, max: 5 });
const TILES = Object.freeze({ min: 4, max: 14, perGroup: 6 });
const TEXT = Object.freeze({ name: 20, label: 28, prefix: 3, suffix: 12 });

export const id = "chart-isometric-treemap-group-platforms-area-exact-tiles";
export const systemInstruction = `Show one whole split into ${GROUPS.min}–${GROUPS.max} ordered groups and their parts as a projected two-level treemap: each group is a low colored platform whose top area is exactly proportional to its total, named with its total on its front face, and each part is a shallow block standing on its group's platform whose top area is exactly proportional to its amount. Block height is uniform and carries no data. Suits revenue by region and product, budget by department and program, portfolio value by asset class and holding, or headcount by function and team. Give groups in reading order, each with a distinct name of 1–${TEXT.name} characters. Give ${TILES.min}–${TILES.max} tiles, at most ${TILES.perGroup} per group and at least one in every group; each tile has a label of 1–${TEXT.label} characters (distinct across all tiles), group (exactly one group's name) and value (a nonnegative amount). List each group's tiles from largest to smallest for the clearest shapes. All values share one unit: an optional prefix of 1–${TEXT.prefix} characters (such as $) and an optional suffix of 1–${TEXT.suffix} characters (such as M or hours). When the values are percentages of the whole that total exactly 100, give the suffix % and no prefix. Omit prefix and suffix when the request gives none; never send empty text. Amounts add up to one meaningful whole and come only from the request; never invent or round them. When the request has more groups or parts than fit, combine the smallest ones into one group or tile whose name says what it combines (such as Other teams), with their exact sum, rather than dropping any supplied amount; otherwise never add an Other tile. Zero amounts are listed, not drawn. ${presentationInstruction("that names the whole")}`;

const groupProperties = { name: { type: "string", minLength: 1, maxLength: TEXT.name } };
const tileProperties = {
  label: { type: "string", minLength: 1, maxLength: TEXT.label },
  group: { type: "string", minLength: 1, maxLength: TEXT.name },
  value: { type: "number", minimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    groups: {
      type: "array",
      minItems: GROUPS.min,
      maxItems: GROUPS.max,
      items: { type: "object", additionalProperties: false, properties: groupProperties, required: ["name"] },
    },
    tiles: {
      type: "array",
      minItems: TILES.min,
      maxItems: TILES.max,
      items: { type: "object", additionalProperties: false, properties: tileProperties, required: ["label", "group", "value"] },
    },
    prefix: { type: "string", minLength: 1, maxLength: TEXT.prefix },
    suffix: { type: "string", minLength: 1, maxLength: TEXT.suffix },
  },
  required: ["groups", "tiles"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const groups = requireList(value.groups, "groups", { min: GROUPS.min, max: GROUPS.max, noun: "groups" }).map((group, index) => {
    requireObject(group, `groups[${index}]`);
    requireKnownFields(group, `groups[${index}]`, groupProperties);
    return { name: requiredExactText(group.name, `groups[${index}].name`, { max: TEXT.name }) };
  });
  requireDistinctText(groups.map((group) => group.name), "groups[].name");
  const names = new Set(groups.map((group) => group.name));
  const tiles = requireList(value.tiles, "tiles", { min: TILES.min, max: TILES.max, noun: "tiles" }).map((tile, index) => {
    requireObject(tile, `tiles[${index}]`);
    requireKnownFields(tile, `tiles[${index}]`, tileProperties);
    const group = requiredExactText(tile.group, `tiles[${index}].group`, { max: TEXT.name });
    if (!names.has(group)) throw new TypeError(`tiles[${index}].group must be exactly one group's name: ${[...names].join(", ")}`);
    return {
      label: requiredText(tile.label, `tiles[${index}].label`, { max: TEXT.label }),
      group,
      value: requiredNumber(tile.value, `tiles[${index}].value`, { min: 0 }),
    };
  });
  requireDistinctText(tiles.map((tile) => tile.label), "tiles[].label");
  for (const group of groups) {
    const members = tiles.filter((tile) => tile.group === group.name);
    if (!members.length) throw new TypeError(`Group "${group.name}" needs at least one tile`);
    if (members.length > TILES.perGroup) throw new TypeError(`Group "${group.name}" has ${members.length} tiles; a group holds at most ${TILES.perGroup}`);
    requiredNumber(sumAmounts(members.map((tile) => tile.value)), `Group "${group.name}" total`);
  }
  const total = requiredNumber(sumAmounts(tiles.map((tile) => tile.value)), "tiles total");
  if (total <= 0) throw new TypeError("At least one tile needs a positive value");
  const prefix = optionalUnit(value.prefix, "prefix", { max: TEXT.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: TEXT.suffix });
  if (suffix === "%") {
    requirePercentageTotal(tiles.map((tile) => tile.value), "percentage tiles");
    if (prefix !== undefined) throw new TypeError("percentage tiles must omit a prefix");
  }
  return {
    ...presentationText(value),
    groups,
    tiles,
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTreemapPlatforms(parameters, measureText, options, localize);
  return {
    body: React.createElement(TreemapPlatformsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
