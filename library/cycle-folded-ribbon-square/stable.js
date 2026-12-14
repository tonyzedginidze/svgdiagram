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
import { FoldedRibbonCycleBody, layoutFoldedRibbonCycle } from "./cycle-folded-ribbon-square.jsx";

export const id = "cycle-folded-ribbon-square";

const STAGE_TEXT = Object.freeze({ title: 22, description: 110 });
const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: STAGE_TEXT.title },
  description: { type: "string", minLength: 1, maxLength: STAGE_TEXT.description },
  icon: { type: "string", minLength: 1 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: 4,
      maxItems: 4,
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

export const systemInstruction = [
  "Draw a four-stage repeating cycle as four folded diagonal ribbon arrows wrapping clockwise around a central square plate, with a contrasting icon inside each arrowhead and four symmetrical flanking stage cards.",
  "Useful for continuous improvement cycles, incident response loops, iterative product experimentation, or recurring operational governance.",
  `Supply exactly four stages in clockwise order starting at top-right (top-right, bottom-right, bottom-left, top-left), each with a distinct title up to ${STAGE_TEXT.title} characters, a concise specific description up to ${STAGE_TEXT.description} characters, and an icon.`,
  NODE_ICON_INSTRUCTION,
  "Preserve the supplied stage order; geometry shows clockwise recurrence only, never durations, proportions, or completion.",
  presentationInstruction("that names the repeating cycle"),
].join(" ");

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { min: 4, max: 4 }).map((stage, index) => {
    const field = `stages[${index}]`;
    requireKnownFields(stage, field, stageProperties);
    return {
      title: requiredText(stage.title, `${field}.title`, { max: STAGE_TEXT.title }),
      description: requiredText(stage.description, `${field}.description`, { max: STAGE_TEXT.description }),
      icon: requiredIcon(stage.icon, `${field}.icon`),
    };
  });
  requireDistinctText(stages.map(({ title }) => title), "Cycle stages");
  return { ...presentationText(value), stages };
}

export const options = {
  colors: { ...DESIGN_STYLE_OPTIONS.colors, default: "palette" },
  palette: DESIGN_STYLE_OPTIONS.palette,
  cardFill: DESIGN_STYLE_OPTIONS.cardFill,
  cardShape: DESIGN_STYLE_OPTIONS.cardShape,
  borderWeight: DESIGN_STYLE_OPTIONS.borderWeight,
  shadow: DESIGN_STYLE_OPTIONS.shadow,
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  finish: DESIGN_STYLE_OPTIONS.finish,
};

export function render(parameters, { measureText, options: renderOptions }) {
  const layout = layoutFoldedRibbonCycle(parameters, measureText, renderOptions);
  return {
    body: React.createElement(FoldedRibbonCycleBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
