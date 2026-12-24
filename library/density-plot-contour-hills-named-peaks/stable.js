import React from "react";
import {
  englishLabels,
  NUMERIC_AXIS_SCHEMA,
  STABLE_RESPONSE_PROPERTIES,
  validNumericAxis,
  presentationText,
  presentationInstruction,
  requireObject,
  requireKnownFields,
  requireList,
  requiredText,
  requiredNumber,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import { layoutContourDensity, ContourDensityBody } from "./density-plot-contour-hills-named-peaks.jsx";

export const id = "density-plot-contour-hills-named-peaks";

const LIMITS = Object.freeze({ groups: [2, 5], name: 16, countLabel: 16 });

export const systemInstruction = `Show where many observations sit on two numeric measures as a contour density map: the observations fall into ${LIMITS.groups[0]} to ${LIMITS.groups[1]} groups, and the chart sums one smooth hill per group and traces nested contour bands, each contour enclosing a stated share of all observations. It suits customers by visits and spend, deals by size and cycle length, sessions by duration and pages, or employees by tenure and pay. xAxis and yAxis each give label (1 to 24 characters) and, only when the request states it, unit (1 to 12 characters). countLabel (up to ${LIMITS.countLabel} characters) names what is counted in the request's terms, such as Customers. groups lists the groups, each with a distinct name up to ${LIMITS.name} characters, x and y, the group's center on the two axes, width and height, its spread on the horizontal and vertical axis as one standard deviation in that axis's unit, both above zero, and count, the whole number of observations in the group, at least 1. Never invent groups, centers, spreads or counts: every number comes from the request, and the chart derives each group's share, the total and the contour levels itself. ${presentationInstruction("that names the observations and the two measures")}`;

const GROUP_PROPERTIES = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  x: { type: "number" },
  y: { type: "number" },
  width: { type: "number", exclusiveMinimum: 0 },
  height: { type: "number", exclusiveMinimum: 0 },
  count: { type: "integer", minimum: 1 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    xAxis: NUMERIC_AXIS_SCHEMA,
    yAxis: NUMERIC_AXIS_SCHEMA,
    countLabel: { type: "string", minLength: 1, maxLength: LIMITS.countLabel },
    groups: {
      type: "array",
      minItems: LIMITS.groups[0],
      maxItems: LIMITS.groups[1],
      items: { type: "object", additionalProperties: false, properties: GROUP_PROPERTIES, required: ["name", "x", "y", "width", "height", "count"] },
    },
  },
  required: ["xAxis", "yAxis", "countLabel", "groups"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

function requiredSpread(value, field) {
  const spread = requiredNumber(value, field, { min: 0 });
  if (spread === 0) throw new TypeError(`${field} must be above zero`);
  return spread;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const xAxis = validNumericAxis(value.xAxis, "xAxis");
  const yAxis = validNumericAxis(value.yAxis, "yAxis");
  const countLabel = requiredText(value.countLabel, "countLabel", { max: LIMITS.countLabel });
  const groups = requireList(value.groups, "groups", { min: LIMITS.groups[0], max: LIMITS.groups[1], noun: "groups" }).map((group, index) => {
    const field = `groups[${index}]`;
    requireObject(group, field);
    requireKnownFields(group, field, GROUP_PROPERTIES);
    return {
      name: requiredText(group.name, `${field}.name`, { max: LIMITS.name }),
      x: requiredNumber(group.x, `${field}.x`),
      y: requiredNumber(group.y, `${field}.y`),
      width: requiredSpread(group.width, `${field}.width`),
      height: requiredSpread(group.height, `${field}.height`),
      count: requiredNumber(group.count, `${field}.count`, { min: 1, max: Number.MAX_SAFE_INTEGER, integer: true }),
    };
  });
  requireDistinctText(groups.map((group) => group.name), "groups[].name");
  return { ...presentationText(value), xAxis, yAxis, countLabel, groups };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutContourDensity(parameters, measureText, localize);
  return {
    body: React.createElement(ContourDensityBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
