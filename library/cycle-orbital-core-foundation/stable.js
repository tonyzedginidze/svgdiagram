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
import { OrbitalCoreBody, layoutOrbitalCore } from "./cycle-orbital-core-foundation.jsx";

export const id = "cycle-orbital-core-foundation";

const LIMITS = Object.freeze({
  stages: [4, 8],
  components: [2, 4],
  hubTitle: 24,
  hubDescription: 64,
  stageTitle: 26,
  stageDescription: 48,
  foundationLabel: 16,
  foundationTitle: 38,
  componentLabel: 20,
});

export const systemInstruction = `Show a continuous lifecycle as an even ring of circular stage nodes orbiting a central core medallion, with horizontal mirrored callout cards on the left and right and a supporting foundation bar underneath. It suits AI development lifecycles, DevSecOps loops, data platform operations, product feedback cycles, and quality management systems. hub describes the central core: title (up to ${LIMITS.hubTitle} characters), description (up to ${LIMITS.hubDescription} characters), and icon (a Tabler icon such as tabler:brain). stages holds an even number of ${LIMITS.stages[0]}–${LIMITS.stages[1]} ordered stages (4, 6, or 8) running clockwise from top-right; each has title (up to ${LIMITS.stageTitle} characters), description (up to ${LIMITS.stageDescription} characters), and icon (a Tabler icon such as tabler:database, tabler:filter, tabler:sitemap, tabler:activity, tabler:user-check, tabler:shield-check, tabler:server, or tabler:refresh). Stage numbers (01, 02, ...) and the cycle count badge derive automatically; do not prefix titles with numbers. foundation describes the base layer beneath the cycle: label (short badge text up to ${LIMITS.foundationLabel} characters, such as Foundation), title (up to ${LIMITS.foundationTitle} characters), and components (${LIMITS.components[0]}–${LIMITS.components[1]} supporting items, each with label up to ${LIMITS.componentLabel} characters and icon such as tabler:cpu, tabler:cloud, or tabler:server-2). ${presentationInstruction("that names the lifecycle and its scope")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const hubSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.hubTitle),
    description: textSchema(LIMITS.hubDescription),
    icon: textSchema(48),
  },
  required: ["title", "description", "icon"],
  additionalProperties: false,
};

const stageSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.stageTitle),
    description: textSchema(LIMITS.stageDescription),
    icon: textSchema(48),
  },
  required: ["title", "description", "icon"],
  additionalProperties: false,
};

const componentSchema = {
  type: "object",
  properties: {
    label: textSchema(LIMITS.componentLabel),
    icon: textSchema(48),
  },
  required: ["label", "icon"],
  additionalProperties: false,
};

const foundationSchema = {
  type: "object",
  properties: {
    label: textSchema(LIMITS.foundationLabel),
    title: textSchema(LIMITS.foundationTitle),
    components: { type: "array", items: componentSchema, minItems: LIMITS.components[0], maxItems: LIMITS.components[1] },
  },
  required: ["label", "title", "components"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: hubSchema,
    stages: { type: "array", items: stageSchema, minItems: LIMITS.stages[0], maxItems: LIMITS.stages[1] },
    foundation: foundationSchema,
  },
  required: ["hub", "stages", "foundation"],
  additionalProperties: false,
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);

  requireObject(v.hub, "hub");
  requireKnownFields(v.hub, "hub", hubSchema.properties);
  const hub = {
    title: requiredText(v.hub.title, "hub.title", { max: LIMITS.hubTitle }),
    description: requiredText(v.hub.description, "hub.description", { max: LIMITS.hubDescription }),
    icon: requiredIcon(v.hub.icon, "hub.icon"),
  };

  requireList(v.stages, "stages", { min: LIMITS.stages[0], max: LIMITS.stages[1], noun: "stages" });
  if (v.stages.length % 2 !== 0) {
    throw new TypeError(`stages must have an even count (4, 6, or 8) for symmetric left/right callouts; received ${v.stages.length}`);
  }
  const stages = v.stages.map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageSchema.properties);
    return {
      title: requiredText(stage.title, `${field}.title`, { max: LIMITS.stageTitle }),
      description: requiredText(stage.description, `${field}.description`, { max: LIMITS.stageDescription }),
      icon: requiredIcon(stage.icon, `${field}.icon`),
    };
  });
  requireDistinctText(stages.map((stage) => stage.title), "stages.title");

  requireObject(v.foundation, "foundation");
  requireKnownFields(v.foundation, "foundation", foundationSchema.properties);
  requireList(v.foundation.components, "foundation.components", {
    min: LIMITS.components[0],
    max: LIMITS.components[1],
    noun: "foundation components",
  });
  const components = v.foundation.components.map((component, index) => {
    const field = `foundation.components[${index}]`;
    requireObject(component, field);
    requireKnownFields(component, field, componentSchema.properties);
    return {
      label: requiredText(component.label, `${field}.label`, { max: LIMITS.componentLabel }),
      icon: requiredIcon(component.icon, `${field}.icon`),
    };
  });
  requireDistinctText(components.map((component) => component.label), "foundation.components.label");

  const foundation = {
    label: requiredText(v.foundation.label, "foundation.label", { max: LIMITS.foundationLabel }),
    title: requiredText(v.foundation.title, "foundation.title", { max: LIMITS.foundationTitle }),
    components,
  };

  return {
    ...presentationText(v),
    hub,
    stages,
    foundation,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutOrbitalCore(parameters, measureText, renderOptions, localize);
  return {
    body: React.createElement(OrbitalCoreBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
