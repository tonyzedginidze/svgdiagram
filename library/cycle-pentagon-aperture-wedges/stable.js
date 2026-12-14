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
import { PentagonApertureBody, layoutPentagonAperture } from "./cycle-pentagon-aperture-wedges.jsx";

export const id = "cycle-pentagon-aperture-wedges";

const LIMITS = Object.freeze({
  stages: [4, 6],
  hubLabel: 22,
  label: 24,
  description: 96,
});

export const systemInstruction = `Show a cyclic or hub-anchored model of ${LIMITS.stages[0]}–${LIMITS.stages[1]} stages (5 for a pentagon aperture) as rotating camera-shutter wedge blades framing a central polygonal hub, with stage icons and numerals inside each blade and ordered callout blocks flanking left and right. It suits product lifecycles, operating loops, capability wheels, and recurring strategic frameworks.
hub holds the unifying center with label (short 1–3 word core name, up to ${LIMITS.hubLabel} characters) and icon (a fitting Tabler icon such as tabler:trophy, tabler:target, or tabler:shield-check).
stages holds ${LIMITS.stages[0]}–${LIMITS.stages[1]} ordered stages clockwise starting from the top blade. Each stage has label (short 1–3 word heading, up to ${LIMITS.label} characters), description (concise explanation, up to ${LIMITS.description} characters), and icon (a fitting Tabler icon such as tabler:chart-bar, tabler:bulb, tabler:hourglass, tabler:target, or tabler:settings). Stage numbers (01, 02, ...) derive automatically; do not prefix labels with numbers. Never invent numbers, dates, or metrics. ${presentationInstruction("that names the cycle or framework")}`;

const hubSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.hubLabel },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["label", "icon"],
};

const stageSchema = {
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
    hub: hubSchema,
    stages: {
      type: "array",
      minItems: LIMITS.stages[0],
      maxItems: LIMITS.stages[1],
      items: stageSchema,
    },
  },
  required: ["hub", "stages"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.hub, "hub");
  requireKnownFields(value.hub, "hub", hubSchema.properties);
  const hub = {
    label: requiredText(value.hub.label, "hub.label", { max: LIMITS.hubLabel }),
    icon: requiredIcon(value.hub.icon, "hub.icon"),
  };
  const rawStages = requireList(value.stages, "stages", {
    min: LIMITS.stages[0],
    max: LIMITS.stages[1],
    noun: "cycle stages",
  });
  const stages = rawStages.map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageSchema.properties);
    return {
      label: requiredText(stage.label, `${field}.label`, { max: LIMITS.label }),
      description: requiredText(stage.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(stage.icon, `${field}.icon`),
    };
  });
  requireDistinctText(stages.map((s) => s.label), "stages.label");
  return {
    ...presentationText(value),
    hub,
    stages,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutPentagonAperture(parameters, measureText, renderOptions);
  return {
    body: React.createElement(PentagonApertureBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
