import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireKnownFields,
  requireList,
  requiredText,
  requireDistinctText,
  requiredNumber,
} from "svgdiagram-ai/kit";
import {
  layoutDiagram,
  DiagramBody,
} from "./chart-exact-unit-share-icon-arrays.jsx";
export const id = "chart-exact-unit-share-icon-arrays";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
export const systemInstruction =
  "Show two to four exact supplied unit shares using one consistent person glyph per unit. Every metric has title up to 24 characters, description up to 48 characters, numerator an integer 0 to 30 or explicit null if unknown, and denominator an integer 1 to 30 or explicit null if unknown. A known numerator cannot exceed its known denominator; denominator null requires numerator null. Known zero and known full shares retain their exact fractions. Unknown numerator with known denominator shows only neutral units and the supplied unknownLabel up to 26 characters; unknown denominator draws no fabricated unit icons. Supply footnote up to 88 characters explaining that each icon represents one supplied unit and positions do not identify individuals. Never invent counts, convert percentages or infer unit membership. Suitable for program attendance, licensed accounts and project staffing. " +
  presentationInstruction("that names the exact unit shares");
const properties = {
  title: text(24),
  description: text(48),
  numerator: { type: ["integer", "null"], minimum: 0, maximum: 30 },
  denominator: { type: ["integer", "null"], minimum: 1, maximum: 30 },
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unknownLabel: text(26),
    footnote: text(88),
    metrics: {
      type: "array",
      minItems: 2,
      maxItems: 4,
      items: {
        type: "object",
        additionalProperties: false,
        properties,
        required: ["title", "description", "numerator", "denominator"],
      },
    },
  },
  required: ["unknownLabel", "footnote", "metrics"],
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const metrics = requireList(value.metrics, "metrics", {
    min: 2,
    max: 4,
    noun: "exact unit shares",
  }).map((m, i) => {
    requireKnownFields(m, `metrics[${i}]`, properties);
    const numerator =
        m.numerator === null
          ? null
          : requiredNumber(m.numerator, `metrics[${i}].numerator`, {
              min: 0,
              max: 30,
              integer: true,
            }),
      denominator =
        m.denominator === null
          ? null
          : requiredNumber(m.denominator, `metrics[${i}].denominator`, {
              min: 1,
              max: 30,
              integer: true,
            });
    if (denominator === null && numerator !== null)
      throw new TypeError(
        "An unknown denominator requires an unknown numerator",
      );
    if (numerator !== null && denominator !== null && numerator > denominator)
      throw new TypeError("Selected units cannot exceed the supplied total");
    return {
      title: requiredText(m.title, `metrics[${i}].title`, { max: 24 }),
      description: requiredText(m.description, `metrics[${i}].description`, {
        max: 48,
      }),
      numerator,
      denominator,
    };
  });
  requireDistinctText(
    metrics.map((m) => m.title),
    "Metric titles",
  );
  return {
    ...presentationText(value),
    unknownLabel: requiredText(value.unknownLabel, "unknownLabel", { max: 26 }),
    footnote: requiredText(value.footnote, "footnote", { max: 88 }),
    metrics,
  };
}
export function render(parameters, { measureText }) {
  const layout = layoutDiagram(parameters, measureText);
  return {
    body: React.createElement(DiagramBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}
export default { id, systemInstruction, responseSchema, validate, render };
