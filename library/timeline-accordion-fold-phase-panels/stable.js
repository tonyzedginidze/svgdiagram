import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalTimeLabel, presentationInstruction, presentationText, requireAllOrNone, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { AccordionBody, layoutAccordion } from "./timeline-accordion-fold-phase-panels.jsx";

export const id = "timeline-accordion-fold-phase-panels";

const LIMITS = Object.freeze({ phases: [3, 6], name: 24, date: 14, description: 90 });

export const systemInstruction = `Show a short sequence of phases on one strip of paper folded like an accordion: each phase owns one folded panel, in order from left to right, so the plan reads as one continuous unfolding story. It suits a product roadmap, an onboarding plan, a campaign or event schedule, or a migration in stages. Give three to six phases in the request's order. Each phase has a name of 1–${LIMITS.name} characters, an optional date of 1–${LIMITS.date} characters written as the request gives it (a month, quarter, year or range such as Mar–Apr), and a description of 1–${LIMITS.description} characters: one specific, informative sentence about what happens in that phase, from the request's facts and your own knowledge of the subject. Give a date for every phase or for none, and never invent a date, number or amount the request does not state. ${presentationInstruction("that names the plan and where it leads")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    phases: {
      type: "array",
      minItems: LIMITS.phases[0],
      maxItems: LIMITS.phases[1],
      items: {
        type: "object",
        properties: {
          name: { type: "string", minLength: 1, maxLength: LIMITS.name },
          date: { type: "string", minLength: 1, maxLength: LIMITS.date },
          description: { type: "string", minLength: 1, maxLength: LIMITS.description },
        },
        required: ["name", "description"],
      },
    },
  },
  required: ["phases"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.phases, "phases", { min: LIMITS.phases[0], max: LIMITS.phases[1], noun: "phases" });
  const phases = value.phases.map((phase, index) => {
    const field = `phases[${index}]`;
    requireObject(phase, field);
    const date = optionalTimeLabel(phase.date, `${field}.date`, { max: LIMITS.date });
    return {
      name: requiredText(phase.name, `${field}.name`, { max: LIMITS.name }),
      ...(date !== undefined && { date }),
      description: requiredText(phase.description, `${field}.description`, { max: LIMITS.description }),
    };
  });
  requireAllOrNone(phases, "date", "Give a date for every phase or for none");
  return { ...presentationText(value), phases };
}

export function render({ title, subtext, ...parameters }, { measureText, options }) {
  const layout = layoutAccordion(parameters, measureText);
  return {
    body: React.createElement(AccordionBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
