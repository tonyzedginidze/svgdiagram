import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredExactText,
  requiredText,
} from "svgdiagram-ai/kit";
import { InfinityProcessBody, layoutInfinityProcess } from "./cycle-dimensional-infinity-single-overpass-owned-phases.jsx";

export const id = "cycle-dimensional-infinity-single-overpass-owned-phases";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const stageProperties = { loop: text(18), title: text(18) };
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    loops: { type: "array", minItems: 2, maxItems: 2, items: text(18) },
    stages: { type: "array", minItems: 4, maxItems: 4,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["loop", "title"] } },
  },
  required: ["loops", "stages"],
};

export const systemInstruction = `Show one continuous four-stage repeating process in two named phases as a substantial dimensional infinity route. Suitable for design and delivery, selling and serving, or building and learning. loops contains two distinct supplied phase names of up to 18 characters in travel order. stages contains exactly four distinct supplied titles of up to 18 characters in execution order, two in the first phase followed by two in the second. Each stage has loop exactly matching its phase name; the first two match loops[0] and the last two loops[1]. For example, Prepare contains Design then Test, followed by Operate containing Deliver then Learn, and Learn returns directly to Design. The route passes through all four stages before repeating: the two lobes are not independent cycles. A real separated overpass at the crossing is neither a junction, shared review, decision, branch, handoff state nor an extra stage. Preserve all supplied stage identities, memberships and order. Stage widths, phase areas, material depth and arrow lengths are schematic and imply no duration, proportion, strength, measured quantity or observed completion. Never invent numbers, dependencies, new stages, split routes or successful outcomes. ${presentationInstruction("that names the repeating process")}`;

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish,
  accent: { type: "color", label: "Continuous process", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const loops = requireList(value.loops, "loops", { min: 2, max: 2, noun: "named phases" })
    .map((name, index) => requiredExactText(name, `loops[${index}]`, { max: 18 }));
  requireDistinctText(loops, "phase names");
  const stages = requireList(value.stages, "stages", { min: 4, max: 4, noun: "ordered recurring stages" })
    .map((stage, index) => {
      const field = `stages[${index}]`;
      requireKnownFields(stage, field, stageProperties);
      const loop = requiredExactText(stage.loop, `${field}.loop`, { max: 18 });
      if (loop !== loops[Math.floor(index / 2)]) {
        throw new TypeError(`${field}.loop must exactly name its supplied ordered phase ${loops[Math.floor(index / 2)]}`);
      }
      return { loop, title: requiredText(stage.title, `${field}.title`, { max: 18 }) };
    });
  requireDistinctText(stages.map(stage => stage.title), "stage titles");
  return { ...presentationText(value), loops, stages };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutInfinityProcess(parameters, measureText, options);
  return {
    body: React.createElement(InfinityProcessBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
