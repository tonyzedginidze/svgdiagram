import React from "react";
import {
  englishLabels,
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
import { NautilusShellWedgesBody, layoutNautilusShellWedges } from "./hub-nautilus-shell-wedges.jsx";

export const id = "hub-nautilus-shell-wedges";

const LIMITS = Object.freeze({
  stages: [4, 6],
  hubTitle: 22,
  hubDescription: 64,
  title: 24,
  description: 96,
});

export const systemInstruction = `Show a central hub surrounded by ${LIMITS.stages[0]}–${LIMITS.stages[1]} ordered components drawn as a nautilus shell of rounded radial wedges stepping down in outer radius clockwise from lower-left through top to lower-right, with flanking callout cards. It suits prioritized growth drivers, strategic pillars, phased focus areas, and tiered capability models around one shared core. hub holds the central circular summary with title (up to ${LIMITS.hubTitle} characters) and description (up to ${LIMITS.hubDescription} characters). stages holds ${LIMITS.stages[0]}–${LIMITS.stages[1]} ordered components from largest (01) to smallest, each with title (up to ${LIMITS.title} characters), description (concise explanation in the flanking callout card, up to ${LIMITS.description} characters), and icon (a Tabler icon such as tabler:building-skyscraper, tabler:target-arrow, tabler:heart-handshake, tabler:trophy, or tabler:database). Chamber numerals (01, 02, ...) derive automatically; do not prefix titles with numbers. Never invent metrics, percentages, or dates not in the request. ${presentationInstruction("that names the model")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const hubSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.hubTitle),
    description: textSchema(LIMITS.hubDescription),
  },
  required: ["title", "description"],
  additionalProperties: false,
};

const stageSchema = {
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
    hub: hubSchema,
    stages: {
      type: "array",
      items: stageSchema,
      minItems: LIMITS.stages[0],
      maxItems: LIMITS.stages[1],
    },
  },
  required: ["hub", "stages"],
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
  requireObject(v.hub, "hub");
  requireKnownFields(v.hub, "hub", hubSchema.properties);
  const hub = {
    title: requiredText(v.hub.title, "hub.title", { max: LIMITS.hubTitle }),
    description: requiredText(v.hub.description, "hub.description", { max: LIMITS.hubDescription }),
  };
  requireList(v.stages, "stages", { min: LIMITS.stages[0], max: LIMITS.stages[1], noun: "shell stages" });
  const stages = v.stages.map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageSchema.properties);
    return {
      title: requiredText(stage.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(stage.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(stage.icon, `${field}.icon`),
    };
  });
  requireDistinctText(stages.map((s) => s.title), "stages.title");
  return {
    ...presentationText(v),
    hub,
    stages,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutNautilusShellWedges(parameters, measureText, renderOptions, localize);
  return {
    body: React.createElement(NautilusShellWedgesBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
