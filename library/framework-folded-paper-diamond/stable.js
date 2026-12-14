import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { FoldedPaperDiamondBody, layoutFoldedPaperDiamond } from "./framework-folded-paper-diamond.jsx";

export const id = "framework-folded-paper-diamond";

const LIMITS = Object.freeze({
  pillars: 4,
  label: 24,
  description: 110,
  center: 22,
});

export const systemInstruction = `Show a four-pillar framework as a sculptural folded-paper rounded diamond with two cylindrically shaded vertical flaps (top and bottom) wrapping over a recessed central window and two folded side wings (right and left), with numbered medallions (1–4 clockwise) on the faces and paired callout blocks flanking left and right. It suits operating models, strategic pillars, governance frameworks, and balanced four-part systems around a shared core.
pillars holds exactly ${LIMITS.pillars} ordered pillars placed clockwise from the top (1: top flap, 2: right wing, 3: bottom flap, 4: left wing). Each pillar has label (short 1–3 word heading, up to ${LIMITS.label} characters), description (concise explanation, up to ${LIMITS.description} characters), and icon (a fitting Tabler icon such as tabler:compass, tabler:cpu, tabler:rocket, or tabler:chart-line). Optional center names the shared core inside the diamond's recessed central window (up to ${LIMITS.center} characters) when the request supplies a unifying theme or core concept. Pillar numbers (1–4) derive automatically; do not prefix labels with numbers. Never invent numbers, dates, or metrics. ${presentationInstruction("that names the four-pillar framework")}`;

const pillarSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.label },
    description: { type: "string", minLength: 1, maxLength: LIMITS.description },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["label", "description", "icon"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: { type: "string", minLength: 1, maxLength: LIMITS.center },
    pillars: {
      type: "array",
      minItems: LIMITS.pillars,
      maxItems: LIMITS.pillars,
      items: pillarSchema,
    },
  },
  required: ["pillars"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const center = optionalText(value.center, "center", { max: LIMITS.center });
  const rawPillars = requireList(value.pillars, "pillars", {
    min: LIMITS.pillars,
    max: LIMITS.pillars,
    noun: "framework pillars",
  });
  const pillars = rawPillars.map((pillar, index) => {
    const field = `pillars[${index}]`;
    requireObject(pillar, field);
    requireKnownFields(pillar, field, pillarSchema.properties);
    return {
      label: requiredText(pillar.label, `${field}.label`, { max: LIMITS.label }),
      description: requiredText(pillar.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(pillar.icon, `${field}.icon`),
    };
  });
  requireDistinctText(pillars.map((pillar) => pillar.label), "pillars.label");
  return {
    ...presentationText(value),
    ...(center !== undefined ? { center } : {}),
    pillars,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutFoldedPaperDiamond(parameters, measureText, renderOptions);
  return {
    body: React.createElement(FoldedPaperDiamondBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
