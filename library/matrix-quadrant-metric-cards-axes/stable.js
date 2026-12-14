import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  matrixAxisSchema,
  presentationInstruction,
  presentationText,
  requireChoice,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
  validateMatrixAxis,
} from "svgdiagram-ai/kit";
import { QuadrantMetricMatrixBody, layoutQuadrantMetricMatrix } from "./matrix-quadrant-metric-cards-axes.jsx";

export const id = "matrix-quadrant-metric-cards-axes";

const POSITIONS = Object.freeze(["top-left", "top-right", "bottom-left", "bottom-right"]);

const LIMITS = Object.freeze({
  attributes: [2, 3],
  attribute: 16,
  quadrantTitle: 22,
  description: 96,
  attributeValue: 22,
});

export const systemInstruction = `Show a 2×2 strategic classification as four structured quadrant panels framed by named horizontal and vertical axes, each panel containing a header, icon, summary, and 2–3 shared attribute cells. It suits BCG growth-share matrices, impact-effort matrices, risk-urgency triage, and customer portfolio classifications. xAxis and yAxis each hold label (up to 24 characters) and distinct low and high endpoint names (up to 20 characters each). Set xReversed to true only when the horizontal axis increases to the left (such as the classic BCG growth-share matrix where High relative market share is on the left and Low on the right); omit or set false otherwise. attributes holds ${LIMITS.attributes[0]}–${LIMITS.attributes[1]} distinct shared attribute labels (up to ${LIMITS.attribute} characters each), such as Growth, Market share, and Strategy. quadrants holds exactly 4 objects, one for each position (${POSITIONS.join(", ")}); each has position, title (up to ${LIMITS.quadrantTitle} characters), description (up to ${LIMITS.description} characters), icon (a Tabler icon such as tabler:stars, tabler:help, tabler:cash, or tabler:paw), and values (one concise value up to ${LIMITS.attributeValue} characters per attribute, in the exact order of attributes). Quadrant numbers (01–04) and axis-coordinate subtitles derive automatically from position and axes. ${presentationInstruction("that names the 2×2 matrix or portfolio")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const quadrantSchema = {
  type: "object",
  properties: {
    position: { type: "string", enum: POSITIONS },
    title: textSchema(LIMITS.quadrantTitle),
    description: textSchema(LIMITS.description),
    icon: textSchema(48),
    values: { type: "array", items: textSchema(LIMITS.attributeValue), minItems: LIMITS.attributes[0], maxItems: LIMITS.attributes[1] },
  },
  required: ["position", "title", "description", "icon", "values"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    xAxis: { ...matrixAxisSchema(), additionalProperties: false },
    yAxis: { ...matrixAxisSchema(), additionalProperties: false },
    xReversed: { type: "boolean" },
    attributes: { type: "array", items: textSchema(LIMITS.attribute), minItems: LIMITS.attributes[0], maxItems: LIMITS.attributes[1] },
    quadrants: { type: "array", items: quadrantSchema, minItems: 4, maxItems: 4 },
  },
  required: ["xAxis", "yAxis", "attributes", "quadrants"],
  additionalProperties: false,
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);

  const xAxis = validateMatrixAxis(v.xAxis, "xAxis");
  requireKnownFields(v.xAxis, "xAxis", responseSchema.properties.xAxis.properties);
  const yAxis = validateMatrixAxis(v.yAxis, "yAxis");
  requireKnownFields(v.yAxis, "yAxis", responseSchema.properties.yAxis.properties);

  if (v.xReversed !== undefined && typeof v.xReversed !== "boolean") {
    throw new TypeError("xReversed must be a boolean");
  }
  const xReversed = v.xReversed === undefined ? false : v.xReversed;

  requireList(v.attributes, "attributes", { min: LIMITS.attributes[0], max: LIMITS.attributes[1], noun: "attributes" });
  const attributes = v.attributes.map((label, idx) => requiredText(label, `attributes[${idx}]`, { max: LIMITS.attribute }));
  requireDistinctText(attributes, "attributes");

  requireList(v.quadrants, "quadrants", { min: 4, max: 4, noun: "quadrants" });
  const seenPositions = new Set();
  const quadrants = v.quadrants.map((q, idx) => {
    const field = `quadrants[${idx}]`;
    requireObject(q, field);
    requireKnownFields(q, field, quadrantSchema.properties);
    const position = requireChoice(q.position, `${field}.position`, POSITIONS);
    if (seenPositions.has(position)) throw new TypeError(`quadrants has duplicate position ${JSON.stringify(position)}`);
    seenPositions.add(position);
    requireList(q.values, `${field}.values`, { min: attributes.length, max: attributes.length, noun: "attribute values, one per attribute" });
    return {
      position,
      title: requiredText(q.title, `${field}.title`, { max: LIMITS.quadrantTitle }),
      description: requiredText(q.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(q.icon, `${field}.icon`),
      values: q.values.map((val, vIdx) => requiredText(val, `${field}.values[${vIdx}]`, { max: LIMITS.attributeValue })),
    };
  });
  requireDistinctText(quadrants.map((q) => q.title), "quadrants.title");

  return {
    ...presentationText(v),
    xAxis,
    yAxis,
    ...(v.xReversed !== undefined && { xReversed }),
    attributes,
    quadrants,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutQuadrantMetricMatrix(parameters, measureText, renderOptions);
  return {
    body: React.createElement(QuadrantMetricMatrixBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
