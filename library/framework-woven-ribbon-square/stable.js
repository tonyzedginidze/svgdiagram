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
import { WovenRibbonSquareBody, layoutWovenRibbonSquare } from "./framework-woven-ribbon-square.jsx";

export const id = "framework-woven-ribbon-square";

const LIMITS = Object.freeze({
  pillars: 4,
  label: 18,
  title: 28,
  description: 96,
});

export const systemInstruction = `Show a four-part interdependent framework as four diagonal folded ribbons woven over and under one another inside a rounded square, with each corner pocket linked to an outer detail card. It suits operating models, product growth engines, platform capabilities, brand pillars, and balanced strategic dimensions across any subject. pillars holds exactly ${LIMITS.pillars} entries ordered top-left, top-right, bottom-left, bottom-right. Each pillar has label (short 1–2 word caption drawn along its diagonal ribbon, up to ${LIMITS.label} characters), title (heading on the paired corner card, up to ${LIMITS.title} characters), description (concise explanation on the card, up to ${LIMITS.description} characters), and icon (a Tabler icon drawn in the folded corner pocket, such as tabler:bulb, tabler:cpu, tabler:clock-hour-4, or tabler:settings). Never invent numbers or percentages not present in the request. ${presentationInstruction("that names the framework")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const pillarSchema = {
  type: "object",
  properties: {
    label: textSchema(LIMITS.label),
    title: textSchema(LIMITS.title),
    description: textSchema(LIMITS.description),
    icon: textSchema(48),
  },
  required: ["label", "title", "description", "icon"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    pillars: { type: "array", items: pillarSchema, minItems: LIMITS.pillars, maxItems: LIMITS.pillars },
  },
  required: ["pillars"],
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
  requireList(v.pillars, "pillars", { min: LIMITS.pillars, max: LIMITS.pillars, noun: "framework pillars" });
  const pillars = v.pillars.map((pillar, index) => {
    const field = `pillars[${index}]`;
    requireObject(pillar, field);
    requireKnownFields(pillar, field, pillarSchema.properties);
    return {
      label: requiredText(pillar.label, `${field}.label`, { max: LIMITS.label }),
      title: requiredText(pillar.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(pillar.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(pillar.icon, `${field}.icon`),
    };
  });
  requireDistinctText(pillars.map((pillar) => pillar.title), "pillars.title");
  return {
    ...presentationText(v),
    pillars,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutWovenRibbonSquare(parameters, measureText, renderOptions);
  return {
    body: React.createElement(WovenRibbonSquareBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
