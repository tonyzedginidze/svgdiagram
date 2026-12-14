import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { ProsConsBody, layoutProsCons } from "./pros-cons-subject-header-split-marks.jsx";

export const id = "pros-cons-subject-header-split-marks";

const LIMITS = Object.freeze({
  name: 40, description: 100, label: 16, point: 80, verdict: 120, minPoints: 2, maxPoints: 5,
});

export const systemInstruction = `Weigh one subject by its pros and cons: a decision, product, approach, policy, or choice, such as adopting a four-day week, moving to the cloud, or buying an electric car.
Give subject.name up to 40 characters, subject.icon as one icon id, and optional subject.description up to 100 characters. Give prosLabel and consLabel, each up to 16 characters, heading the two sides in the request's own words and language (such as Pros and Cons, or Strengths and Risks). Give two to five pros and two to five cons, each a plain, specific sentence of 4 to 80 characters; use the facts the request gives and your own knowledge of the subject to fill in what it leaves out. Add a verdict only when the request asks for a recommendation or conclusion: one sentence up to 120 characters that weighs the two sides. Never invent numbers, amounts, percentages, or dates; use them only when supplied in the request. ${presentationInstruction("that names the question")}
Icons: use a Tabler icon that fits the subject (such as tabler:calendar-week, tabler:cloud, tabler:car, tabler:home, tabler:users). When the subject is a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:notion, thesvg-color:github-light, thesvg-color:stripe).`;

const pointList = { type: "array", minItems: LIMITS.minPoints, maxItems: LIMITS.maxPoints, items: { type: "string", minLength: 4, maxLength: LIMITS.point } };

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    subject: {
      type: "object",
      properties: {
        name: { type: "string", maxLength: LIMITS.name },
        icon: { type: "string", maxLength: 64 },
        description: { type: "string", maxLength: LIMITS.description },
      },
      required: ["name", "icon"],
    },
    prosLabel: { type: "string", maxLength: LIMITS.label },
    consLabel: { type: "string", maxLength: LIMITS.label },
    pros: pointList,
    cons: pointList,
    verdict: { type: "string", maxLength: LIMITS.verdict },
  },
  required: ["subject", "prosLabel", "consLabel", "pros", "cons"],
};

export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !["cardFill", "colors", "palette"].includes(name))),
  accent: { type: "color", label: "Accent", optional: true },
};

function validSubject(subject) {
  requireObject(subject, "subject");
  const description = optionalText(subject.description, "subject.description", { max: LIMITS.description });
  return {
    name: requiredText(subject.name, "subject.name", { max: LIMITS.name }),
    icon: requiredIcon(subject.icon, "subject.icon"),
    ...(description !== undefined && { description }),
  };
}

function validPoints(points, field) {
  requireList(points, field, { min: LIMITS.minPoints, max: LIMITS.maxPoints, noun: field });
  return points.map((point, index) => requiredText(point, `${field}[${index}]`, { min: 4, max: LIMITS.point }));
}

export function validate(value) {
  requireObject(value, "parameters");
  const verdict = optionalText(value.verdict, "verdict", { max: LIMITS.verdict });
  return {
    ...presentationText(value),
    subject: validSubject(value.subject),
    prosLabel: requiredText(value.prosLabel, "prosLabel", { max: LIMITS.label }),
    consLabel: requiredText(value.consLabel, "consLabel", { max: LIMITS.label }),
    pros: validPoints(value.pros, "pros"),
    cons: validPoints(value.cons, "cons"),
    ...(verdict !== undefined && { verdict }),
  };
}

export function render({ title, subtext, subject, prosLabel, consLabel, pros, cons, verdict }, { measureText, options }) {
  const columns = [{ kind: "pro", label: prosLabel, points: pros }, { kind: "con", label: consLabel, points: cons }];
  const layout = layoutProsCons({ subject, columns, verdict }, measureText, options);
  return {
    body: React.createElement(ProsConsBody, { subject, columns, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
