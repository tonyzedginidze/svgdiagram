import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, FISHBONE_LIMITS, STABLE_RESPONSE_PROPERTIES, fishboneInstruction, fishboneSchema, presentationInstruction, validFishbone,
} from "svgdiagram-ai/kit";
import { FishboneBody, layoutFishbone } from "./fishbone-spine-category-bones-cause-ribs.jsx";

export const id = "fishbone-spine-category-bones-cause-ribs";

const LIMITS = Object.freeze({ ...FISHBONE_LIMITS, effect: 48, description: 64 });

export const systemInstruction = `${fishboneInstruction("with one effect at the head, and possible or established causes grouped into categories along the spine", LIMITS)}
${presentationInstruction("that names the problem being analyzed")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...fishboneSchema(LIMITS),
  },
  required: ["effect", "groups"],
};

const FISHBONE_OPTIONS = Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !name.startsWith("icon") && name !== "alignment"));
export const options = { ...FISHBONE_OPTIONS, ...LINE_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };

export function validate(value) {
  return validFishbone(value, LIMITS);
}

export function render({ title, subtext, effect, groups }, { measureText, options }) {
  const layout = layoutFishbone({ effect, groups }, measureText, options);
  return {
    body: React.createElement(FishboneBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
