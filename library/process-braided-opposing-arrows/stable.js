import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import {
  BraidedOpposingArrowsBody, layoutBraidedOpposingArrows,
} from "./process-braided-opposing-arrows.jsx";

export const id = "process-braided-opposing-arrows";

const LIMITS = Object.freeze({
  stages: { min: 2, max: 4 },
  strands: 2,
  stageTitle: 24,
  stageDescription: 110,
  strandLabel: 24,
});

export const systemInstruction = `Show ${LIMITS.stages.min} to ${LIMITS.stages.max} sequential stages enclosed inside two thick braided ribbon strands that weave over and under each other across the canvas and exit into four opposing arrowheads (two on the left, two on the right). Each enclosed vertical stadium bay holds the stage's centered bold title and icon badge, with its concise description column aligned directly below the bay. It suits dual-stream processes where two complementary or opposing flows intertwine through shared stages, such as product delivery and customer feedback, supply sourcing and demand fulfillment, engineering and security readiness, or acquisition and retention.
Give strands in top-to-bottom entry order, exactly ${LIMITS.strands} of them: each strand is one continuous colored ribbon from left to right with a distinct leftLabel (1 to ${LIMITS.strandLabel} characters) beside its left arrowhead and a distinct rightLabel (1 to ${LIMITS.strandLabel} characters) beside its right arrowhead.
Give stages in left-to-right order (${LIMITS.stages.min} to ${LIMITS.stages.max} stages), each with a distinct title (1 to ${LIMITS.stageTitle} characters), a concise description (1 to ${LIMITS.stageDescription} characters), and one icon id: a Tabler icon that fits (such as tabler:compass, tabler:code, tabler:rocket, tabler:shield-check, tabler:refresh, tabler:chart-bar) or the thesvg-color logo of a named product, company or technology, taking its -light variant when it has one. Ribbon widths and bay sizes are equal and schematic; never invent numbers, percentages, or dates.
${presentationInstruction("that names the dual-stream process")}`;

const strandProperties = {
  leftLabel: { type: "string", minLength: 1, maxLength: LIMITS.strandLabel },
  rightLabel: { type: "string", minLength: 1, maxLength: LIMITS.strandLabel },
};

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.stageTitle },
  icon: { type: "string", minLength: 1, maxLength: 64 },
  description: { type: "string", minLength: 1, maxLength: LIMITS.stageDescription },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    strands: {
      type: "array",
      minItems: LIMITS.strands,
      maxItems: LIMITS.strands,
      items: {
        type: "object",
        additionalProperties: false,
        properties: strandProperties,
        required: ["leftLabel", "rightLabel"],
      },
    },
    stages: {
      type: "array",
      minItems: LIMITS.stages.min,
      maxItems: LIMITS.stages.max,
      items: {
        type: "object",
        additionalProperties: false,
        properties: stageProperties,
        required: ["title", "icon", "description"],
      },
    },
  },
  required: ["strands", "stages"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  accents: { type: "colors", count: 2, label: "Strand accents", optional: true },
};

function validStrand(strand, index) {
  const path = `strands[${index}]`;
  requireObject(strand, path);
  requireKnownFields(strand, path, strandProperties);
  return {
    leftLabel: requiredText(strand.leftLabel, `${path}.leftLabel`, { max: LIMITS.strandLabel }),
    rightLabel: requiredText(strand.rightLabel, `${path}.rightLabel`, { max: LIMITS.strandLabel }),
  };
}

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  return {
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.stageTitle }),
    icon: requiredIcon(stage.icon, `${path}.icon`),
    description: requiredText(stage.description, `${path}.description`, { max: LIMITS.stageDescription }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const strands = requireList(value.strands, "strands", {
    min: LIMITS.strands,
    max: LIMITS.strands,
    noun: "strands",
  }).map(validStrand);
  const stages = requireList(value.stages, "stages", {
    ...LIMITS.stages,
    noun: "stages",
  }).map(validStage);

  requireDistinctText(strands.map(({ leftLabel }) => leftLabel), "left strand labels");
  requireDistinctText(strands.map(({ rightLabel }) => rightLabel), "right strand labels");
  requireDistinctText(stages.map(({ title }) => title), "stage titles");

  return {
    ...presentationText(value),
    strands,
    stages,
  };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutBraidedOpposingArrows(parameters, measureText, options);
  return {
    body: React.createElement(BraidedOpposingArrowsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
