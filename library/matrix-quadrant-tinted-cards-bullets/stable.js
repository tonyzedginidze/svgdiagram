import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, matrixAxisSchema, validateMatrixAxis, optionalText, presentationInstruction, presentationText, requireChoice, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { QUADRANT_POSITIONS, QuadrantMatrixBody, layoutQuadrantMatrix } from "./matrix-quadrant-tinted-cards-bullets.jsx";

export const id = "matrix-quadrant-tinted-cards-bullets";

export const systemInstruction = `Show a 2×2 matrix: two axes that each run from a low to a high end, and the four quadrants they form, each described with a title, an optional one-sentence description, and a few points, such as a positioning map, a skill/will grid, a BCG-style portfolio, or a risk/reward split.
Name each axis in one to three words (such as Market growth or Effort) and give its low and high ends as short labels (such as Low growth and High growth). Give exactly four quadrants, each with its position: top-left, top-right, bottom-left, or bottom-right, where top is the high end of yAxis and right is the high end of xAxis. For each quadrant give a short title, an independently optional one-sentence description of what it means, one to four short points (a recommended action, an example, or a trait, a few words each), and one icon id. Keep axis meanings and quadrant placement grounded in the supplied framework. Preserve supplied points and recommendations; never invent measurements, thresholds, actions or commitments. ${presentationInstruction("that names the matrix")}
Icons: use a Tabler icon that fits the quadrant (such as tabler:star, tabler:trending-up, tabler:coin, tabler:help, tabler:rocket, tabler:shield-check, tabler:users, tabler:trash). When a quadrant is a named product or company, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:github-light).`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    xAxis: matrixAxisSchema(),
    yAxis: matrixAxisSchema(),
    quadrants: {
      type: "array",
      minItems: 4,
      maxItems: 4,
      items: {
        type: "object",
        properties: {
          position: { type: "string", enum: QUADRANT_POSITIONS },
          title: { type: "string", minLength: 1, maxLength: 32 },
          description: { type: "string", minLength: 1, maxLength: 100 },
          icon: { type: "string", minLength: 1, maxLength: 64 },
          points: { type: "array", minItems: 1, maxItems: 4, items: { type: "string", minLength: 1, maxLength: 56 } },
        },
        required: ["position", "title", "icon", "points"],
      },
    },
  },
  required: ["xAxis", "yAxis", "quadrants"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validQuadrant(quadrant, index) {
  const field = `quadrants[${index}]`;
  requireObject(quadrant, field);
  requireChoice(quadrant.position, `${field}.position`, QUADRANT_POSITIONS);
  requireList(quadrant.points, `${field}.points`, { min: 1, max: 4, noun: "points" });
  const description = optionalText(quadrant.description, `${field}.description`, { max: 100 });
  return {
    position: quadrant.position,
    title: requiredText(quadrant.title, `${field}.title`, { max: 32 }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(quadrant.icon, `${field}.icon`),
    points: quadrant.points.map((item, itemIndex) => requiredText(item, `${field}.points[${itemIndex}]`, { max: 56 })),
  };
}

// Quadrants come back in reading order (top-left, top-right, bottom-left, bottom-right), one per position.
export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.quadrants, "quadrants", { min: 4, max: 4, noun: "quadrants" });
  const quadrants = value.quadrants.map(validQuadrant);
  const ordered = QUADRANT_POSITIONS.map((position) => {
    const matches = quadrants.filter((quadrant) => quadrant.position === position);
    if (matches.length !== 1) throw new TypeError(`quadrants must name each position once: ${QUADRANT_POSITIONS.join(", ")}`);
    return matches[0];
  });
  return {
    ...presentationText(value), xAxis: validateMatrixAxis(value.xAxis, "xAxis"), yAxis: validateMatrixAxis(value.yAxis, "yAxis"), quadrants: ordered,
  };
}

export function render({ title, subtext, xAxis, yAxis, quadrants }, { measureText, options }) {
  const layout = layoutQuadrantMatrix({ xAxis, yAxis, quadrants }, measureText, options);
  return {
    body: React.createElement(QuadrantMatrixBody, { quadrants, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
