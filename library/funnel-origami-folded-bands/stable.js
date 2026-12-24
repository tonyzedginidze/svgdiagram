import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { OrigamiFunnelBody, layoutOrigamiFunnel } from "./funnel-origami-folded-bands.jsx";

export const id = "funnel-origami-folded-bands";

const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, title: 24, heading: 40 });
const HEADINGS = ["countLabel", "rateLabel"];

export const systemInstruction = `Show a cohort funnel of ${LIMITS.stages.min} to ${LIMITS.stages.max} ordered stages as stacked paper bands, each folded up into a mountain fold whose peaks nest inside one another and flattened into an exit strip that carries the stage's title, its supplied count and the share kept from the previous stage. Use for sales and marketing funnels, hiring pipelines, user activation, application or admission funnels, and checkout flows.
Give the stages in order from first to last, each with a title of 1 to ${LIMITS.title} characters, its supplied count as a whole number (the first at least 1) that never increases from one stage to the next, all counting the same cohort, and one icon id: a Tabler icon that fits (such as tabler:world, tabler:user-plus, tabler:filter, tabler:file-text, tabler:trophy) or the thesvg-color logo of a named product, company or technology, taking its -light variant when it has one. Use only counts the request supplies; never invent, estimate or round them. Shares are calculated by the drawing. Fold heights are schematic and show stage order only.
countLabel names what the counts are, such as Prospects reaching each stage; rateLabel names the derived share each stage keeps from the previous one, rounded, such as Kept from the previous stage, rounded. Each is 1 to ${LIMITS.heading} characters, distinct, in the request's language.
${presentationInstruction("that names the funnel")}`;

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  count: { type: "integer", minimum: 0 },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: LIMITS.stages.min,
      maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "count", "icon"] },
    },
    ...Object.fromEntries(HEADINGS.map((field) => [field, { type: "string", minLength: 1, maxLength: LIMITS.heading }])),
  },
  required: ["stages", ...HEADINGS],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  colors: DESIGN_STYLE_OPTIONS.colors,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  return {
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }),
    count: requiredNumber(stage.count, `${path}.count`, { min: index ? 0 : 1, integer: true }),
    icon: requiredIcon(stage.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  stages.slice(1).forEach((stage, index) => {
    if (stage.count > stages[index].count) throw new TypeError(`stages[${index + 1}].count must not exceed the previous stage's count`);
  });
  const headings = HEADINGS.map((field) => requiredText(value[field], field, { max: LIMITS.heading }));
  requireDistinctText(headings, HEADINGS.join(", "));
  return { ...presentationText(value), stages, ...Object.fromEntries(HEADINGS.map((field, index) => [field, headings[index]])) };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutOrigamiFunnel(parameters, measureText, options, localize);
  return {
    body: React.createElement(OrigamiFunnelBody, { layout, options, icons: parameters.stages.map((stage) => stage.icon) }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
