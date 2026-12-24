import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./strategy-value-proposition-fit.jsx";

export const id = "strategy-value-proposition-fit";
const kinds=["products","creators","relievers","jobs","gains","pains"];
const blocksFields = {
  block: {type: "string", enum: kinds},
  description: {"type": "string", "minLength": 1, "maxLength": 54},
};
export const systemInstruction = `Put the offer beside the customer profile. The two split forms show how products support the job, relieve pains and create gains for one customer segment. Provide a short concrete entry for each of the six named blocks: products, relievers, creators, jobs, pains and gains. Copy the supplied beforeLabel for the offer heading and the supplied afterLabel for the customer heading verbatim, including initials and single-character labels. Preserve supplied block values and labels. ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    beforeLabel: {"type": "string", "minLength": 1, "maxLength": 28, "description": "The exact supplied left heading for the offer. Copy it verbatim, including a short code or initial."},
    afterLabel: {"type": "string", "minLength": 1, "maxLength": 28, "description": "The exact supplied right heading for the customer or segment. Copy it verbatim, including a short code or initial."},
    blocks: { type: "array", minItems: 6, maxItems: 6, items: { type: "object", additionalProperties: false, properties: blocksFields, required: Object.keys(blocksFields) } },
  },
  required: ["beforeLabel", "afterLabel", "blocks"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const beforeLabel = requiredText(input.beforeLabel, "beforeLabel", { max: 28 });
  const afterLabel = requiredText(input.afterLabel, "afterLabel", { max: 28 });
  const blocks = requireList(input.blocks, "blocks", { min: 6, max: 6, noun: "blocks" }).map((item, i) => {
    const field = `blocks[${i}]`;
    requireKnownFields(item, field, blocksFields);
    return {
      block: requireChoice(item.block, field + ".block", kinds),
      description: requiredText(item.description, field + ".description", { max: 54 }),
    };
  });

  if(!kinds.every(k=>blocks.some(b=>b.block===k))) throw new TypeError("the six value proposition blocks must each occur exactly once");
  return { ...presentationText(input), beforeLabel, afterLabel, blocks };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(parameters, measureText, options, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
