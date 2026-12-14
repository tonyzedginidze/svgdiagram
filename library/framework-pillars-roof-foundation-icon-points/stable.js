import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText,
  requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { PillarsBody, layoutPillars } from "./framework-pillars-roof-foundation-icon-points.jsx";

export const id = "framework-pillars-roof-foundation-icon-points";
const LIMITS = Object.freeze({ pillars: { min: 2, max: 5 }, points: { min: 1, max: 4 }, bandTitle: 60, bandDescription: 100, pillarTitle: 28, point: 44 });

export const systemInstruction = `Show one overarching goal as a gabled roof, two to five parallel pillars and their common foundation. Use for strategic priorities, principles, capabilities or workstreams supporting a shared mission on common values or enablers. The architecture is schematic: it does not encode quantities, sequence or precedence among pillars. Preserve supplied pillar and point order.
Roof and foundation each have a title up to 60 characters and an optional description up to 100 characters. Each pillar has a title up to 28 characters, one fitting icon and one to four neutral points up to 44 characters each explaining what it covers. Use the request's facts and your own knowledge for specific, informative text. Never invent quantities, percentages, measurements, dates or people. ${presentationInstruction("that names the framework")}
Use fitting Tabler icons, such as tabler:users, tabler:rocket, tabler:shield-check, tabler:leaf or tabler:bulb. For a named product, company or technology use its thesvg-color logo, choosing the -light variant when available, such as thesvg-color:figma, thesvg-color:github-light or thesvg-color:postgresql.`;

const textSchema = maxLength => ({ type: "string", minLength: 1, maxLength });
const band = { type: "object", properties: { title: textSchema(LIMITS.bandTitle), description: textSchema(LIMITS.bandDescription) }, required: ["title"] };
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    roof: band,
    pillars: {
      type: "array", minItems: LIMITS.pillars.min, maxItems: LIMITS.pillars.max,
      items: { type: "object", properties: {
        title: textSchema(LIMITS.pillarTitle), icon: textSchema(64),
        points: { type: "array", minItems: LIMITS.points.min, maxItems: LIMITS.points.max, items: textSchema(LIMITS.point) },
      }, required: ["title", "icon", "points"] },
    },
    foundation: band,
  },
  required: ["roof", "pillars", "foundation"],
};
export const options = { ...DESIGN_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };

function validBand(value, field) {
  requireObject(value, field);
  const description = optionalText(value.description, `${field}.description`, { max: LIMITS.bandDescription });
  return { title: requiredText(value.title, `${field}.title`, { max: LIMITS.bandTitle }), ...(description !== undefined && { description }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.pillars, "pillars", { ...LIMITS.pillars, noun: "pillars" });
  return {
    ...presentationText(value),
    roof: validBand(value.roof, "roof"),
    pillars: value.pillars.map((pillar, index) => {
      const field = `pillars[${index}]`;
      requireObject(pillar, field);
      requireList(pillar.points, `${field}.points`, { ...LIMITS.points, noun: "points" });
      return {
        title: requiredText(pillar.title, `${field}.title`, { max: LIMITS.pillarTitle }),
        icon: requiredIcon(pillar.icon, `${field}.icon`),
        points: pillar.points.map((point, pointIndex) => requiredText(point, `${field}.points[${pointIndex}]`, { max: LIMITS.point })),
      };
    }),
    foundation: validBand(value.foundation, "foundation"),
  };
}

export function render({ title, subtext, roof, pillars, foundation }, { measureText, options }) {
  const layout = layoutPillars({ roof, pillars, foundation }, measureText, options);
  return { body: React.createElement(PillarsBody, { pillars, layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
