import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText,
  presentationInstruction, presentationText, requireObject, requireList, requiredText, requireDistinctText,
} from "svgdiagram-ai/kit";
import { layoutDocumentAnatomy, DocumentAnatomyBody } from "./anatomy-document-section-bands-anchored-callouts.jsx";

export const id = "anatomy-document-section-bands-anchored-callouts";
const LIMITS = Object.freeze({ subjectTitle: 32, subjectDescription: 72, sections: [3, 5], label: 28, description: 96, points: [1, 3], point: 42 });
const textSchema = maxLength => ({ type: "string", minLength: 1, maxLength });

export const systemInstruction = `Explain a document, brief, proposal or report as three to five ordered section bands with leaders anchored to their actual positions and callouts explaining each section's purpose. Give subject.title up to 32 characters and an independently optional subject.description up to 72 characters identifying the document's scope. Each section has a distinct label up to 28 characters and a specific description up to 96 characters explaining its purpose, using supplied facts and your own knowledge. A section may independently include one to three supplied example points up to 42 characters each; omit points when the request supplies no examples for that section. Preserve section and point order and keep repeated supplied wording intact. The document and section sizes are schematic, not word counts, physical measurements or importance. Never invent numbers, dates, amounts, quotations or evidence; visibly identify fictional examples. ${presentationInstruction("that names the document and its structure")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    subject: { type: "object", properties: { title: textSchema(LIMITS.subjectTitle), description: textSchema(LIMITS.subjectDescription) }, required: ["title"] },
    sections: {
      type: "array", minItems: LIMITS.sections[0], maxItems: LIMITS.sections[1],
      items: {
        type: "object",
        properties: {
          label: textSchema(LIMITS.label), description: textSchema(LIMITS.description),
          points: { type: "array", minItems: LIMITS.points[0], maxItems: LIMITS.points[1], items: textSchema(LIMITS.point) },
        },
        required: ["label", "description"],
      },
    },
  },
  required: ["subject", "sections"],
};

export const options = {
  ...Object.fromEntries(["cardShape", "cardFill", "borderWeight", "shadow", "typography", "spacing", "finish", "alignment", "colors", "palette"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])),
  alignment: { ...DESIGN_STYLE_OPTIONS.alignment, label: "Document text alignment", default: "start" },
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Section accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireObject(value.subject, "subject");
  const subjectDescription = optionalText(value.subject.description, "subject.description", { max: LIMITS.subjectDescription });
  const sections = requireList(value.sections, "sections", { min: LIMITS.sections[0], max: LIMITS.sections[1] }).map((section, index) => {
    const field = `sections[${index}]`;
    requireObject(section, field);
    return {
      label: requiredText(section.label, `${field}.label`, { max: LIMITS.label }),
      description: requiredText(section.description, `${field}.description`, { max: LIMITS.description }),
      ...(section.points !== undefined && {
        points: requireList(section.points, `${field}.points`, { min: LIMITS.points[0], max: LIMITS.points[1] }).map((point, i) => requiredText(point, `${field}.points[${i}]`, { max: LIMITS.point })),
      }),
    };
  });
  requireDistinctText(sections.map(section => section.label), "section labels");
  return {
    ...presentationText(value),
    subject: { title: requiredText(value.subject.title, "subject.title", { max: LIMITS.subjectTitle }), ...(subjectDescription !== undefined && { description: subjectDescription }) },
    sections,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDocumentAnatomy(parameters, measureText, options, localize);
  return { body: React.createElement(DocumentAnatomyBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
