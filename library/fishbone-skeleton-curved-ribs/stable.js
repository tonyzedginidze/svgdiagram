import React from "react";
import {
  DESIGN_STYLE_OPTIONS, FISHBONE_LIMITS, STABLE_RESPONSE_PROPERTIES, fishboneInstruction, fishboneSchema, presentationInstruction, validFishbone,
} from "svgdiagram-ai/kit";
import { SkeletonBody, layoutSkeleton } from "./fishbone-skeleton-curved-ribs.jsx";

export const id = "fishbone-skeleton-curved-ribs";

const LIMITS = FISHBONE_LIMITS;

export const systemInstruction = `${fishboneInstruction("drawn as a fish skeleton: one effect in the head, and possible or established causes grouped into categories on the ribs along the spine", LIMITS)}
${presentationInstruction("that names the problem being analyzed")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...fishboneSchema(LIMITS),
  },
  required: ["effect", "groups"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  return validFishbone(value, LIMITS);
}

export function render({ title, subtext, effect, groups }, { measureText, options }) {
  const layout = layoutSkeleton({ effect, groups }, measureText, options);
  return {
    body: React.createElement(SkeletonBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
