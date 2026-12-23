import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { LightbulbVennBody, layoutLightbulbVenn } from "./venn-intersecting-lightbulbs.jsx";

export const id = "venn-intersecting-lightbulbs";

const LIMITS = Object.freeze({ title: 24, point: 64, points: { min: 1, max: 3 }, description: 80 });

export const systemInstruction = `Show two complementary forces, ideas, capabilities, or perspectives combining into one shared outcome as two tilted, overlapping illustrated glass lightbulbs with a highlighted central intersection lens and flanking supporting-point columns. Use for syntheses such as customer discovery plus technical leverage creating a product moat, editorial craft plus distribution creating audience reach, or policy rigor plus operational speed creating trusted delivery. Bulb and overlap areas are schematic and do not encode quantities.
Give left, right, and overlap in the schema's order:
- left and right each have a title of 1 to ${LIMITS.title} characters naming that side and points, an array of ${LIMITS.points.min} to ${LIMITS.points.max} distinct supporting phrases of 1 to ${LIMITS.point} characters each, in the supplied order. The title names the side and is not a supporting point.
- overlap has a title of 1 to ${LIMITS.title} characters naming the shared synthesis and a description of 1 to ${LIMITS.description} characters explaining specifically what their intersection produces.
Keep all three titles (left, right, and overlap) distinct. Use the request's facts and established knowledge for specific, informative wording. Never invent numbers, percentages, or dates.
${presentationInstruction("that names the two-part synthesis")}`;

const sideProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  points: {
    type: "array",
    minItems: LIMITS.points.min,
    maxItems: LIMITS.points.max,
    items: { type: "string", minLength: 1, maxLength: LIMITS.point },
  },
};

const overlapProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    left: { type: "object", additionalProperties: false, properties: sideProperties, required: ["title", "points"] },
    right: { type: "object", additionalProperties: false, properties: sideProperties, required: ["title", "points"] },
    overlap: { type: "object", additionalProperties: false, properties: overlapProperties, required: ["title", "description"] },
  },
  required: ["left", "right", "overlap"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validSide(side, field) {
  requireObject(side, field);
  requireKnownFields(side, field, sideProperties);
  const title = requiredText(side.title, `${field}.title`, { max: LIMITS.title });
  const points = requireList(side.points, `${field}.points`, { ...LIMITS.points, noun: "points" })
    .map((point, index) => requiredText(point, `${field}.points[${index}]`, { max: LIMITS.point }));
  requireDistinctText([title, ...points], `${field} title and points`);
  return { title, points };
}

function validOverlap(overlap) {
  requireObject(overlap, "overlap");
  requireKnownFields(overlap, "overlap", overlapProperties);
  return {
    title: requiredText(overlap.title, "overlap.title", { max: LIMITS.title }),
    description: requiredText(overlap.description, "overlap.description", { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const left = validSide(value.left, "left");
  const right = validSide(value.right, "right");
  const overlap = validOverlap(value.overlap);
  requireDistinctText([left.title, right.title, overlap.title], "left, right, and overlap titles");
  return { ...presentationText(value), left, right, overlap };
}

export function render(parameters, { measureText, options, label }) {
  const layout = layoutLightbulbVenn(parameters, measureText, options, label);
  return { body: React.createElement(LightbulbVennBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
