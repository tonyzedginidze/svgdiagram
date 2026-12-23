import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  NODE_ICON_INSTRUCTION,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { Body, layout } from "./venn-four-circle-rosette.jsx";

export const id = "venn-four-circle-rosette";

const LIMITS = Object.freeze({
  sets: 4,
  name: 22,
  description: 96,
  overlap: 22,
  center: 22,
});

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const setProperties = {
  icon: { type: "string", minLength: 1 },
  name: text(LIMITS.name),
  description: text(LIMITS.description),
};

const properties = {
  sets: {
    type: "array",
    minItems: LIMITS.sets,
    maxItems: LIMITS.sets,
    items: {
      type: "object",
      additionalProperties: false,
      properties: setProperties,
      required: Object.keys(setProperties),
    },
  },
  ab: text(LIMITS.overlap),
  bc: text(LIMITS.overlap),
  cd: text(LIMITS.overlap),
  ad: text(LIMITS.overlap),
  center: text(LIMITS.center),
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties },
  required: Object.keys(properties),
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  colors: { ...DESIGN_STYLE_OPTIONS.colors, default: "palette" },
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

export const systemInstruction = `Show four overlapping sets as a symmetric four-circle Venn rosette with translucent single-hue overlap deepening, four leader-linked callout cards, four adjacent pair overlap labels, and one central all-four intersection label. Provide exactly four distinct entries in sets (placed North, East, South, West), each with icon, concise name up to ${LIMITS.name} characters, and informative description up to ${LIMITS.description} characters. Provide short labels up to ${LIMITS.overlap} characters for the four adjacent pair overlaps: ab (1 & 2, top-right), bc (2 & 3, bottom-right), cd (3 & 4, bottom-left), and ad (1 & 4, top-left), plus center up to ${LIMITS.center} characters for the all-four core. Circle areas are schematic and do not encode quantitative set sizes. Never invent metrics, dates, or evidence not in the request; preserve supplied wording. Identify illustrative or hypothetical examples in subtext. ${NODE_ICON_INSTRUCTION} ${presentationInstruction("that names the four-set relationship")}`;

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.sets, "sets", {
    min: LIMITS.sets,
    max: LIMITS.sets,
    noun: "Venn sets",
  });
  const sets = value.sets.map((item, index) => {
    const field = `sets[${index}]`;
    requireKnownFields(item, field, setProperties);
    return {
      icon: requiredIcon(item.icon, `${field}.icon`),
      name: requiredText(item.name, `${field}.name`, { max: LIMITS.name }),
      description: requiredText(item.description, `${field}.description`, { max: LIMITS.description }),
    };
  });
  requireDistinctText(
    sets.map((set) => set.name),
    "sets[].name",
  );
  return {
    ...presentationText(value),
    sets,
    ab: requiredText(value.ab, "ab", { max: LIMITS.overlap }),
    bc: requiredText(value.bc, "bc", { max: LIMITS.overlap }),
    cd: requiredText(value.cd, "cd", { max: LIMITS.overlap }),
    ad: requiredText(value.ad, "ad", { max: LIMITS.overlap }),
    center: requiredText(value.center, "center", { max: LIMITS.center }),
  };
}

export function render(parameters, { measureText, options: renderOptions, label }) {
  const measured = layout(parameters, measureText, renderOptions, label);
  return {
    body: React.createElement(Body, { layout: measured, options: renderOptions }),
    width: measured.width,
    height: measured.height,
    text: presentationText(parameters),
  };
}

export default {
  id,
  responseSchema,
  systemInstruction,
  options,
  validate,
  render,
};
