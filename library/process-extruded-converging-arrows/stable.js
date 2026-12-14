import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { ExtrudedConvergingArrowsBody, layoutExtrudedConvergingArrows } from "./process-extruded-converging-arrows.jsx";

export const id = "process-extruded-converging-arrows";

const LIMITS = Object.freeze({
  inputs: [3, 5],
  title: 26,
  description: 90,
});

export const systemInstruction = `Show ${LIMITS.inputs[0]}–${LIMITS.inputs[1]} radially fanned 3D extruded arrows converging from the left toward a vertical spine, paired with aligned detail cards on the right. It suits parallel drivers, inputs, criteria, or levers that converge on one shared goal or outcome. inputs holds ${LIMITS.inputs[0]}–${LIMITS.inputs[1]} converging items ordered top to bottom. Each input has title (card heading, up to ${LIMITS.title} characters), description (concise explanation on the card, up to ${LIMITS.description} characters), and icon (a Tabler icon drawn on the arrow's 3D top face, such as tabler:bulb, tabler:target-arrow, tabler:hourglass, or tabler:chart-bar). ${presentationInstruction("that names the converging drivers or inputs")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const inputSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.title),
    description: textSchema(LIMITS.description),
    icon: textSchema(48),
  },
  required: ["title", "description", "icon"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    inputs: { type: "array", items: inputSchema, minItems: LIMITS.inputs[0], maxItems: LIMITS.inputs[1] },
  },
  required: ["inputs"],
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
  requireList(v.inputs, "inputs", { min: LIMITS.inputs[0], max: LIMITS.inputs[1], noun: "converging inputs" });
  const inputs = v.inputs.map((item, index) => {
    const field = `inputs[${index}]`;
    requireObject(item, field);
    requireKnownFields(item, field, inputSchema.properties);
    return {
      title: requiredText(item.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(item.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(item.icon, `${field}.icon`),
    };
  });
  requireDistinctText(inputs.map((item) => item.title), "inputs.title");
  return {
    ...presentationText(v),
    inputs,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutExtrudedConvergingArrows(parameters, measureText, renderOptions);
  return {
    body: React.createElement(ExtrudedConvergingArrowsBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
