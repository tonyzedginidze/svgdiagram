import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { TransformationBody, layoutTransformation } from "./transformation-two-panels-arrow.jsx";

export const id = "transformation-two-panels-arrow";

const LIMITS = Object.freeze({ title: 32, points: { min: 1, max: 4 }, point: { min: 1, max: 88 } });
const SIDES = Object.freeze(["before", "after"]);

export const systemInstruction = `Show a change from one state to another: two panels joined by an arrow, the starting state on the left and the resulting state on the right, such as before and after, problem and solution, today and with the new process, or old and new.
Give the starting state as before and the resulting state as after. Each has a title of 1 to ${LIMITS.title} characters that names that state (such as Before, Problem, or With the new process), one icon id, and ${LIMITS.points.min} to ${LIMITS.points.max} points of ${LIMITS.point.min} to ${LIMITS.point.max} characters. Points describe each state with neutral bullets. Preserve the supplied wording, order and state membership, including unchanged constraints and drawbacks. Preserve whether a change is proposed or observed: identify a proposed state as proposed, never as an achieved result. Clearly frame fictional examples as illustrative. The sides need not have the same number of points, and points on the two sides do not pair up row by row. Use the facts the request gives and your own knowledge to make every point specific; never invent numbers, percentages, durations, prices, or dates.
${presentationInstruction("that names the change")}
Icons: a Tabler icon that fits each state (such as tabler:alert-triangle, tabler:clock, tabler:rocket, tabler:circle-check, tabler:bulb), and the thesvg-color logo (its -light variant when it has one) for a named product, company, or technology.`;

const sideSchema = {
  type: "object",
  properties: {
    title: { type: "string", minLength: 1, maxLength: LIMITS.title },
    icon: { type: "string", minLength: 1, maxLength: 64 },
    points: { type: "array", minItems: LIMITS.points.min, maxItems: LIMITS.points.max, items: { type: "string", minLength: LIMITS.point.min, maxLength: LIMITS.point.max } },
  },
  required: ["title", "icon", "points"],
};

export const responseSchema = {
  type: "object",
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...Object.fromEntries(SIDES.map(side => [side, sideSchema])) },
  required: [...SIDES],
};

const TRANSFORMATION_OPTIONS = Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => name !== "colors" && name !== "palette"));
export const options = { ...TRANSFORMATION_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };

function validSide(value, side) {
  requireObject(value, side);
  requireList(value.points, `${side}.points`, { ...LIMITS.points, noun: "points" });
  return {
    title: requiredText(value.title, `${side}.title`, { max: LIMITS.title }),
    icon: requiredIcon(value.icon, `${side}.icon`),
    points: value.points.map((point, index) => requiredText(point, `${side}.points[${index}]`, LIMITS.point)),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  return { ...presentationText(value), ...Object.fromEntries(SIDES.map(side => [side, validSide(value[side], side)])) };
}

export function render({ title, subtext, before, after }, { measureText, options }) {
  const sides = [before, after];
  const layout = layoutTransformation(sides, measureText, options);
  return {
    body: React.createElement(TransformationBody, { sides, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
