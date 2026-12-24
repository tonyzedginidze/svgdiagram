import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireList, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { BLOCK, PodiumBody, blockHeights, layoutPodium } from "./comparison-podium-ranked-blocks-value-heights.jsx";

export const id = "comparison-podium-ranked-blocks-value-heights";

const LIMITS = Object.freeze({ entries: [3, 5], name: 18, prefix: 3, suffix: 12 });

export const systemInstruction = `Show the leaders of a ranking as a winners' podium: first place in the middle, second to its left, third to its right, and fourth and fifth outside them, each block as tall as its value. It suits top sales reps or regions, best-selling products, fastest teams, most-used features or award results. Give optional prefix (1–${LIMITS.prefix} characters, the common currency marker) and optional suffix (1–${LIMITS.suffix} characters, the common unit or magnitude) only when the request states them. Give three to five entries in rank order, first place first, each with a distinct name of 1–${LIMITS.name} characters and a value above zero in one unit where a higher value ranks higher; values never rise from one rank to the next, and tied values keep the request's order. When the request lists more than five, give its top five. No value may be far smaller than the first, since its block would be too low to draw. Never invent, round or reorder values: every number comes from the request. ${presentationInstruction("that names the ranking and its leader")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    entries: {
      type: "array",
      minItems: LIMITS.entries[0],
      maxItems: LIMITS.entries[1],
      items: {
        type: "object",
        properties: { name: { type: "string", minLength: 1, maxLength: LIMITS.name }, value: { type: "number", exclusiveMinimum: 0 } },
        required: ["name", "value"],
      },
    },
  },
  required: ["entries"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.entries, "entries", { min: LIMITS.entries[0], max: LIMITS.entries[1], noun: "entries" });
  const entries = value.entries.map((entry, index) => {
    const field = `entries[${index}]`;
    requireObject(entry, field);
    const amount = requiredNumber(entry.value, `${field}.value`);
    if (amount <= 0) throw new TypeError(`${field}.value must be a finite number above zero`);
    return { name: requiredText(entry.name, `${field}.name`, { max: LIMITS.name }), value: amount };
  });
  requireDistinctText(entries.map((entry) => entry.name), "Entry names");
  const rise = entries.findIndex((entry, index) => index > 0 && entry.value > entries[index - 1].value);
  if (rise >= 0) throw new TypeError(`entries[${rise}].value is above the rank before it; give entries in rank order, highest value first`);
  const lowest = blockHeights(entries.map((entry) => entry.value)).findIndex((height) => height < BLOCK.minHeight);
  if (lowest >= 0) throw new TypeError(`entries[${lowest}].value is too small beside first place to draw as a podium block; show fewer entries`);
  const fields = {};
  for (const key of ["prefix", "suffix"]) {
    const text = optionalText(value[key], key, { max: LIMITS[key] });
    if (text !== undefined) fields[key] = text;
  }
  return { ...presentationText(value), ...fields, entries };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPodium(parameters, measureText, localize);
  return {
    body: React.createElement(PodiumBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
