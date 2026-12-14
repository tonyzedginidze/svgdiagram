import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireChoice, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { EquationBody, OPERATORS, layoutEquation } from "./equation-terms-operators-result.jsx";

export const id = "equation-terms-operators-result";

const LIMITS = Object.freeze({ terms: { min: 2, max: 4 }, label: 24, description: 48 });

export const systemInstruction = `Show an equation in words: two to four named terms joined by arithmetic operators and ending in a result, such as Opening stock plus Returns minus Loans equals Closing stock.
Give ${LIMITS.terms.min} to ${LIMITS.terms.max} terms in reading order, each with a label of 1 to ${LIMITS.label} characters, one icon id, and optionally a description of 1 to ${LIMITS.description} characters. Give one operator between each pair of terms, so one fewer operators than terms, each exactly one of ${OPERATORS.join(", ")}. Then give the result with a label, an icon, and an optional description in the same limits. The result is drawn after an equals sign and is emphasized, so name what the terms produce. A description is optional on each term and on the result, given or omitted independently. Preserve the supplied term and operator order. This drawing is a flat expression with ordinary arithmetic precedence: multiplication and division before addition and subtraction, and equal-precedence operations from left to right. Use only relationships the request states or that are true by definition; keep quantities in compatible units and time periods. When the request explicitly proposes a conceptual equation, identify it as an illustrative metaphor in subtext rather than a measured or guaranteed relationship. Never invent numbers, formulas, percentages, or weights. Labels name quantities or concepts, without embedding operators or hidden grouping.
${presentationInstruction("that names the equation")}
Icons: a Tabler icon that fits each part (such as tabler:users, tabler:coin, tabler:clock, tabler:bulb, tabler:chart-line), and the thesvg-color logo (its -light variant when it has one) for a named product, company, or technology.`;

const partSchema = {
  type: "object",
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.label },
    icon: { type: "string", minLength: 1, maxLength: 64 },
    description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  },
  required: ["label", "icon"],
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    terms: { type: "array", minItems: LIMITS.terms.min, maxItems: LIMITS.terms.max, items: partSchema },
    operators: { type: "array", minItems: LIMITS.terms.min - 1, maxItems: LIMITS.terms.max - 1, items: { type: "string", enum: [...OPERATORS] } },
    result: partSchema,
  },
  required: ["terms", "operators", "result"],
};

const EQUATION_OPTIONS = Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => name !== "colors" && name !== "palette"));
export const options = { ...EQUATION_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };

function validPart(part, field) {
  requireObject(part, field);
  const description = optionalText(part.description, `${field}.description`, { max: LIMITS.description });
  return { label: requiredText(part.label, `${field}.label`, { max: LIMITS.label }), icon: requiredIcon(part.icon, `${field}.icon`), ...(description !== undefined && { description }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.terms, "terms", { ...LIMITS.terms, noun: "terms" });
  requireList(value.operators, "operators", { min: value.terms.length - 1, max: value.terms.length - 1, noun: "operators, one between each pair of terms" });
  return {
    ...presentationText(value),
    terms: value.terms.map((term, index) => validPart(term, `terms[${index}]`)),
    operators: value.operators.map((operator, index) => requireChoice(operator, `operators[${index}]`, OPERATORS)),
    result: validPart(value.result, "result"),
  };
}

export function render({ title, subtext, terms, operators, result }, { measureText, options }) {
  const layout = layoutEquation({ terms, operators, result }, measureText, options);
  return {
    body: React.createElement(EquationBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
