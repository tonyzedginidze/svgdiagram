import React from "react";
import {
  englishLabels,
  PLOT_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireList,
  requireObject,
  requirePercentageTotal,
  requiredExactText,
  requiredNumber,
  requiredText,
  sumAmounts,
  optionalUnit,
} from "svgdiagram-ai/kit";
import { TreemapBody, layoutTreemap } from "./chart-treemap-grouped-squarified-tiles-values.jsx";

const GROUPS = Object.freeze({ min: 2, max: 6 });
const TILES = Object.freeze({ min: 3, max: 24, perGroup: 8 });
const TEXT = Object.freeze({ name: 24, label: 40, prefix: 3, suffix: 12 });

export const id = "chart-treemap-grouped-squarified-tiles-values";
export const systemInstruction = `Show one whole split into ${GROUPS.min}–${GROUPS.max} ordered groups and their parts as a two-level treemap: each group is a colored region headed by its name and total, and each part is a tile whose area is exactly proportional to its amount. Suits budgets by department and line item, revenue by region and product, headcount by function and team, or portfolio holdings by asset class and position. Give groups in reading order, each with a distinct name of 1–${TEXT.name} characters. Give ${TILES.min}–${TILES.max} tiles, at most ${TILES.perGroup} per group and at least one in every group; each tile has a label of 1–${TEXT.label} characters (distinct across all tiles), group (exactly one group's name) and value (a nonnegative amount). List each group's tiles from largest to smallest for the clearest shapes. All values share one unit: an optional prefix of 1–${TEXT.prefix} characters (such as $) and an optional suffix of 1–${TEXT.suffix} characters (such as M or hours). When the values are percentages of the whole that total exactly 100, give the suffix % and no prefix. Omit prefix and suffix when the request gives none; never send empty text. Amounts add up to one meaningful whole and come only from the request; never invent or round them. When the request has more groups or parts than fit, combine the smallest ones into one group or tile whose name says what it combines (such as Other teams), with their exact sum, rather than dropping any supplied amount; otherwise never add an Other tile. Zero amounts are listed, not drawn. ${presentationInstruction("that names the whole")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    groups: {
      type: "array",
      minItems: GROUPS.min,
      maxItems: GROUPS.max,
      items: {
        type: "object",
        properties: { name: { type: "string", minLength: 1, maxLength: TEXT.name } },
        required: ["name"],
      },
    },
    tiles: {
      type: "array",
      minItems: TILES.min,
      maxItems: TILES.max,
      items: {
        type: "object",
        properties: {
          label: { type: "string", minLength: 1, maxLength: TEXT.label },
          group: { type: "string", minLength: 1, maxLength: TEXT.name },
          value: { type: "number", minimum: 0 },
        },
        required: ["label", "group", "value"],
      },
    },
    prefix: { type: "string", minLength: 1, maxLength: TEXT.prefix },
    suffix: { type: "string", minLength: 1, maxLength: TEXT.suffix },
  },
  required: ["groups", "tiles"],
};

export const options = { ...PLOT_STYLE_OPTIONS, colors: { ...PLOT_STYLE_OPTIONS.colors, default: "palette" }, accent: { type: "color", label: "Accent", optional: true } };

export function validate(value) {
  requireObject(value, "parameters");
  const groups = requireList(value.groups, "groups", { min: GROUPS.min, max: GROUPS.max, noun: "groups" }).map((group, index) => {
    requireObject(group, `groups[${index}]`);
    return { name: requiredExactText(group.name, `groups[${index}].name`, { max: TEXT.name }) };
  });
  requireDistinctText(groups.map((group) => group.name), "groups[].name");
  const names = new Set(groups.map((group) => group.name));
  const tiles = requireList(value.tiles, "tiles", { min: TILES.min, max: TILES.max, noun: "tiles" }).map((tile, index) => {
    requireObject(tile, `tiles[${index}]`);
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
    const count = tiles.filter((tile) => tile.group === group.name).length;
    if (!count) throw new TypeError(`Group "${group.name}" needs at least one tile`);
    if (count > TILES.perGroup) throw new TypeError(`Group "${group.name}" has ${count} tiles; a group holds at most ${TILES.perGroup}`);
    requiredNumber(sumAmounts(tiles.filter((tile) => tile.group === group.name).map((tile) => tile.value)), `Group "${group.name}" total`);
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
  const layout = layoutTreemap(parameters, measureText, options, localize);
  return {
    body: React.createElement(TreemapBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
