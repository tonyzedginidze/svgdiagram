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
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import {
  InterlockingFractionPiesBody,
  layoutInterlockingFractionPies,
} from "./cycle-interlocking-fraction-pies.jsx";

export const id = "cycle-interlocking-fraction-pies";

const LIMITS = Object.freeze({
  stages: 4,
  title: 22,
  description: 108,
});

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show a 4-stage repeating cycle as four interlocking 3/4-circle fraction-pie units arranged in 90-degree rotational symmetry around a shared central vertex, where each unit pairs a bright semicircle (icon and upright title) with a darker folded-under quarter-wedge (stage number 01–04) linked to a flanking corner callout. It suits continuous product discovery, PDCA quality loops, quarterly planning cycles, and customer retention flywheels.
stages holds exactly ${LIMITS.stages} ordered stages clockwise from the top unit (01 top-right, 02 bottom-right, 03 bottom-left, 04 top-left). Each stage has title (concise 1–3 word heading, up to ${LIMITS.title} characters), description (specific, informative explanation, up to ${LIMITS.description} characters), and icon. ${NODE_ICON_INSTRUCTION}
Stage numbers (01–04) derive automatically; do not prefix titles with numbers. Pie wedges are schematic equal shapes and do not encode quantities or durations. Never invent numbers, dates, or metrics not in the request. ${presentationInstruction("that names the cycle")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: LIMITS.stages,
      maxItems: LIMITS.stages,
      items: {
        type: "object",
        additionalProperties: false,
        properties: stageProperties,
        required: ["title", "description", "icon"],
      },
    },
  },
  required: ["stages"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rawStages = requireList(value.stages, "stages", {
    min: LIMITS.stages,
    max: LIMITS.stages,
    noun: "cycle stages",
  });
  const stages = rawStages.map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageProperties);
    return {
      title: requiredText(stage.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(stage.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(stage.icon, `${field}.icon`),
    };
  });
  requireDistinctText(stages.map((stage) => stage.title), "stages.title");
  return {
    ...presentationText(value),
    stages,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutInterlockingFractionPies(parameters, measureText, renderOptions);
  return {
    body: React.createElement(InterlockingFractionPiesBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
