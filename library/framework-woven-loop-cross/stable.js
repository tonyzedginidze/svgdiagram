import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { WovenLoopCrossBody, layoutWovenLoopCross } from "./framework-woven-loop-cross.jsx";

export const id = "framework-woven-loop-cross";

const LIMITS = Object.freeze({ pillars: 4, title: 24, description: 90 });
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const pillarFields = { title: text(LIMITS.title), description: text(LIMITS.description), icon: text(64) };

export const systemInstruction = `Show four interdependent parts of one framework as four hairpin loops woven into a locked cross: one loop points up, right, down and left, each loop's long leg forms one side of a shared central window, and every loop passes over and under both neighbours so no part holds without the other three. Use for the pillars of an operating model (people, process, technology, data), four go-to-market functions that hand work to each other (marketing, sales, success, product), or four capabilities a transformation must build together. Give exactly ${LIMITS.pillars} pillars in the supplied order, drawn top, right, bottom, then left; each has a distinct title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what that part contributes and how it relies on the others, and one icon id. The weave is a motif for mutual dependence: equal loops imply no size, rank, sequence or measured effect. Never invent numbers or results. Icons: a Tabler icon that fits (such as tabler:users, tabler:route, tabler:server, tabler:database), or the thesvg-color logo for a named product, company or technology, taking its -light variant when it has one. ${presentationInstruction("that names the framework")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    pillars: { type: "array", minItems: LIMITS.pillars, maxItems: LIMITS.pillars, items: { type: "object", additionalProperties: false, properties: pillarFields, required: Object.keys(pillarFields) } },
  },
  required: ["pillars"],
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const pillars = requireList(value.pillars, "pillars", { min: LIMITS.pillars, max: LIMITS.pillars }).map((pillar, index) => {
    const field = `pillars[${index}]`;
    requireObject(pillar, field);
    requireKnownFields(pillar, field, pillarFields);
    return {
      title: requiredText(pillar.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(pillar.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(pillar.icon, `${field}.icon`),
    };
  });
  requireDistinctText(pillars.map((pillar) => pillar.title), "Pillar titles");
  return { ...presentationText(value), pillars };
}

export const options = Object.fromEntries(["typography", "iconShape", "iconPaint", "iconShell", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

export function render(parameters, { measureText, options }) {
  const layout = layoutWovenLoopCross(parameters, measureText, options);
  return {
    body: React.createElement(WovenLoopCrossBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
