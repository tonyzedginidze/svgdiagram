import React from "react";
import { DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireList, requireObject, requiredIcon, requiredText } from "svgdiagram-ai/kit";
import { NestedCirclesBody, layoutNestedCircles } from "./hub-nested-circles-crescent-pills.jsx";

export const id = "hub-nested-circles-crescent-pills";
const LIMITS = Object.freeze({ hub: 24, minRings: 1, maxRings: 3, name: 28, minPoints: 2, maxPoints: 6, point: 24 });

export const systemInstruction = `Show a named hub with one to three successive enclosing levels, each explaining a broader context, such as core, actual and augmented product benefits or the layers around an application's domain. Circle positions and sizes are schematic. Enclosing levels do not by themselves assert cumulative set membership, dependency direction or measured quantities. Give specific points belonging to each named level, using the request's facts and your own knowledge.
Give hub.title in one to three words, at most 24 characters, and hub.icon. Give one to three rings ordered from innermost to outermost. Each ring has a name of at most 28 characters and two to six points, each a phrase of at most 24 characters. Never invent numbers, amounts, percentages, dates or durations, and never infer them from circle sizes.
${presentationInstruction("that names the enclosing levels")}
Use a fitting Tabler hub icon, such as tabler:target, tabler:heart or tabler:database. For a named product, company or technology, use its thesvg-color logo, with the -light variant when variants exist, such as thesvg-color:github-light or thesvg-color:stripe.`;

export const responseSchema = {
  type: "object", properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: { type: "object", properties: { title: { type: "string", minLength: 1, maxLength: LIMITS.hub }, icon: { type: "string", minLength: 1, maxLength: 64 } }, required: ["title", "icon"] },
    rings: { type: "array", minItems: LIMITS.minRings, maxItems: LIMITS.maxRings, items: { type: "object", properties: {
      name: { type: "string", minLength: 1, maxLength: LIMITS.name },
      points: { type: "array", minItems: LIMITS.minPoints, maxItems: LIMITS.maxPoints, items: { type: "string", minLength: 1, maxLength: LIMITS.point } },
    }, required: ["name", "points"] } },
  }, required: ["hub", "rings"],
};

const OMITTED_OPTIONS = new Set(["cardShape", "alignment", "borderWeight", "shadow"]);
export const options = { ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !OMITTED_OPTIONS.has(name))), accent: { type: "color", label: "Accent", optional: true } };

export function validate(value) {
  requireObject(value, "parameters");
  requireObject(value.hub, "hub");
  requireList(value.rings, "rings", { min: LIMITS.minRings, max: LIMITS.maxRings, noun: "rings" });
  return { ...presentationText(value), hub: { title: requiredText(value.hub.title, "hub.title", { max: LIMITS.hub }), icon: requiredIcon(value.hub.icon, "hub.icon") }, rings: value.rings.map((ring, index) => {
    const field = `rings[${index}]`;
    requireObject(ring, field);
    requireList(ring.points, `${field}.points`, { min: LIMITS.minPoints, max: LIMITS.maxPoints, noun: "points" });
    return { name: requiredText(ring.name, `${field}.name`, { max: LIMITS.name }), points: ring.points.map((point, at) => requiredText(point, `${field}.points[${at}]`, { max: LIMITS.point })) };
  }) };
}

export function render({ title, subtext, hub, rings }, { measureText, options }) {
  const layout = layoutNestedCircles(hub, rings, measureText, options);
  return { body: React.createElement(NestedCirclesBody, { hub, layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
