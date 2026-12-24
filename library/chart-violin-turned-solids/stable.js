import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ViolinTurnedSolidsBody, layoutViolinTurnedSolids } from "./chart-violin-turned-solids.jsx";

export const id = "chart-violin-turned-solids";

const LIMITS = Object.freeze({ groups: [3, 6], values: [12, 60], name: 24, valueLabel: 36, unit: 12, value: 1000000 });

export const systemInstruction = `Compare the shape of three to six distributions on one vertical value axis as a violin plot: each group is a turned solid whose width at every value is the kernel density of its observations, with a darker sleeve over the middle half, a ring at the median and a dot for every observation. Use it where skew, a long tail or two clusters matter: sales cycle length by segment, response time by region, order value by channel, delivery days by carrier or salary by level. Give valueLabel (up to ${LIMITS.valueLabel} characters) naming what was measured, and unit (up to ${LIMITS.unit} characters, such as days, minutes or USD). groups holds ${LIMITS.groups[0]} to ${LIMITS.groups[1]} groups in the request's order, each with a distinct name up to ${LIMITS.name} characters and values: ${LIMITS.values[0]} to ${LIMITS.values[1]} raw observations in that unit, each from -${LIMITS.value} to ${LIMITS.value}, with at least two distinct values per group. Keep repeated and extreme observations exactly as given. The chart derives the density, quartiles, median and counts, so never add them. Never invent observations: every number comes from the request. ${presentationInstruction("that names the compared distributions")}`;

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    groups: {
      type: "array", minItems: LIMITS.groups[0], maxItems: LIMITS.groups[1],
      items: {
        type: "object", additionalProperties: false,
        properties: {
          name: { type: "string", minLength: 1, maxLength: LIMITS.name },
          values: {
            type: "array", minItems: LIMITS.values[0], maxItems: LIMITS.values[1],
            items: { type: "number", minimum: -LIMITS.value, maximum: LIMITS.value },
          },
        },
        required: ["name", "values"],
      },
    },
  },
  required: ["valueLabel", "unit", "groups"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(input) {
  requireObject(input, "parameters");
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const valueLabel = requiredText(input.valueLabel, "valueLabel", { max: LIMITS.valueLabel });
  const unit = requiredText(input.unit, "unit", { max: LIMITS.unit });
  const schema = fields.groups.items.properties;
  const groups = requireList(input.groups, "groups", { min: LIMITS.groups[0], max: LIMITS.groups[1], noun: "groups" }).map((group, i) => {
    const field = `groups[${i}]`;
    requireObject(group, field);
    requireKnownFields(group, field, schema);
    const name = requiredText(group.name, `${field}.name`, { max: LIMITS.name });
    const values = requireList(group.values, `${field}.values`, { min: LIMITS.values[0], max: LIMITS.values[1], noun: "observations" })
      .map((value, k) => requiredNumber(value, `${field}.values[${k}]`, { min: -LIMITS.value, max: LIMITS.value }));
    if (new Set(values).size < 2) throw new TypeError(`${field}.values needs at least two distinct observations`);
    return { name, values };
  });
  requireDistinctText(groups.map((group) => group.name), "group names");
  return { ...presentationText(input), valueLabel, unit, groups };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutViolinTurnedSolids(parameters, measureText, options, localize);
  return {
    body: React.createElement(ViolinTurnedSolidsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
