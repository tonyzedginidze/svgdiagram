import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, TIMELINE_STYLE_OPTIONS, optionalText,
  presentationInstruction, presentationText, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { AnatomyBody, layoutAnatomy } from "./anatomy-center-subject-side-callouts-markers.jsx";

export const id = "anatomy-center-subject-side-callouts-markers";
const LIMITS = Object.freeze({ subjectTitle: 32, subjectDescription: 72, callouts: [3, 8], title: 32, description: 80 });

export const systemInstruction = `Explain the parts of one subject with three to eight callouts around a central symbolic icon and name. Use for the components or features of a product, device, document, organism or concept. This is a schematic parts overview, not a cutaway or an illustration of exact physical positions.
Give subject.title up to 32 characters, subject.icon and an optional subject.description up to 72 characters. Give three to eight callouts, each with title up to 32 characters and an independently optional description up to 80 characters explaining what that part does. The first half, rounded up, appears on the left; the remainder appears on the right, in input order. Do not infer physical locations from these positions. Keep the wording specific and informative, using supplied facts and your own knowledge. Never invent numbers, amounts, measurements, percentages or dates. ${presentationInstruction("that names the subject and its parts")}
Use a fitting Tabler subject icon, such as tabler:device-mobile, tabler:file-invoice, tabler:browser, tabler:car, tabler:cpu or tabler:plant. For a named product, company or technology use its thesvg-color logo, choosing the -light variant when available, such as thesvg-color:stripe or thesvg-color:github-light.`;

const textSchema = maxLength => ({ type: "string", minLength: 1, maxLength });
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    subject: { type: "object", properties: { title: textSchema(LIMITS.subjectTitle), icon: textSchema(64), description: textSchema(LIMITS.subjectDescription) }, required: ["title", "icon"] },
    callouts: { type: "array", minItems: LIMITS.callouts[0], maxItems: LIMITS.callouts[1], items: { type: "object", properties: { title: textSchema(LIMITS.title), description: textSchema(LIMITS.description) }, required: ["title"] } },
  },
  required: ["subject", "callouts"],
};

const CENTERED_OPTIONS = Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => name !== "alignment"));
export const options = {
  ...CENTERED_OPTIONS, ...LINE_STYLE_OPTIONS,
  markerSize: { ...TIMELINE_STYLE_OPTIONS.markerSize, label: "Part markers" },
  accent: { type: "color", label: "Accent", optional: true },
};

function validText(value, field, titleMax, descriptionMax) {
  requireObject(value, field);
  const description = optionalText(value.description, `${field}.description`, { max: descriptionMax });
  return { title: requiredText(value.title, `${field}.title`, { max: titleMax }), ...(description !== undefined && { description }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.callouts, "callouts", { min: LIMITS.callouts[0], max: LIMITS.callouts[1], noun: "callouts" });
  return {
    ...presentationText(value),
    subject: { ...validText(value.subject, "subject", LIMITS.subjectTitle, LIMITS.subjectDescription), icon: requiredIcon(value.subject.icon, "subject.icon") },
    callouts: value.callouts.map((callout, index) => validText(callout, `callouts[${index}]`, LIMITS.title, LIMITS.description)),
  };
}

export function render({ title, subtext, subject, callouts }, { measureText, options }) {
  const layout = layoutAnatomy({ subject, callouts }, measureText, options);
  return { body: React.createElement(AnatomyBody, { subject, layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
