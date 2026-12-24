import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { GaltonBoardBody, layoutGaltonBoard } from "./chart-galton-board-outcome-distribution.jsx";

export const id = "chart-galton-board-outcome-distribution";

const LIMITS = Object.freeze({ counts: { min: 5, max: 11 }, label: 22, unit: 12, countLabel: 20, targetLabel: 24, magnitude: 1e6, count: 1e8, balls: 42 });

export const systemInstruction = `Show where supplied outcomes landed as a Galton board: balls dropped through a triangle of pegs settle into ${LIMITS.counts.min} to ${LIMITS.counts.max} slotted bins, one bin per consecutive equal-width interval, each bin holding one ball per markValue observations, with a dashed line at a supplied target boundary and the derived totals on each side of it. Use it for forecast accuracy of closed deals, delivery days against a promised date, sprint points against commitment, or test scores against a pass mark.
Give label, the measured variable, 1 to ${LIMITS.label} characters, and unit, its unit of measure, 1 to ${LIMITS.unit} characters. Give countLabel, the plural noun for what is counted, 1 to ${LIMITS.countLabel} characters, such as deals or orders. Supply the first lower edge as a whole start from -${LIMITS.magnitude} to ${LIMITS.magnitude} and a whole binWidth from 1 to ${LIMITS.magnitude}. Give target, a supplied whole number at a strictly interior bin boundary, and targetLabel, 1 to ${LIMITS.targetLabel} characters naming it, such as On forecast. Intervals include their lower edge and exclude their upper edge.
Give markValue, the whole number of observations one ball stands for (1 when each ball is one observation), and counts, ${LIMITS.counts.min} to ${LIMITS.counts.max} whole counts in ascending interval order, each a multiple of markValue and at most ${LIMITS.balls} balls, with at least one observation overall. Totals are derived from the counts. Use only supplied numbers; never invent, estimate, round, rebin or rescale them, and never fill a missing interval.
${presentationInstruction("that names the observed distribution")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    label: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Exact supplied name of the measured variable." },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Exact supplied unit of measure of the variable." },
    countLabel: { type: "string", minLength: 1, maxLength: LIMITS.countLabel, description: "Plural noun for what is counted, such as deals." },
    start: { type: "integer", minimum: -LIMITS.magnitude, maximum: LIMITS.magnitude, description: "Lower edge of the first interval." },
    binWidth: { type: "integer", minimum: 1, maximum: LIMITS.magnitude, description: "Width of every interval." },
    target: { type: "number", minimum: 1 - LIMITS.magnitude, maximum: LIMITS.counts.max * LIMITS.magnitude, description: "Supplied target at a strictly interior bin boundary." },
    targetLabel: { type: "string", minLength: 1, maxLength: LIMITS.targetLabel, description: "Name of the target line." },
    markValue: { type: "integer", minimum: 1, maximum: LIMITS.count, description: `Observations one ball stands for; every count is a multiple of it and at most ${LIMITS.balls} balls.` },
    counts: {
      type: "array", minItems: LIMITS.counts.min, maxItems: LIMITS.counts.max, description: "Supplied observation counts per interval, in ascending interval order.",
      items: { type: "integer", minimum: 0, maximum: LIMITS.count },
    },
  },
  required: ["label", "unit", "countLabel", "start", "binWidth", "target", "targetLabel", "markValue", "counts"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const label = requiredText(value.label, "label", { max: LIMITS.label });
  const unit = requiredText(value.unit, "unit", { max: LIMITS.unit });
  const countLabel = requiredText(value.countLabel, "countLabel", { max: LIMITS.countLabel });
  const start = requiredNumber(value.start, "start", { min: -LIMITS.magnitude, max: LIMITS.magnitude, integer: true });
  const binWidth = requiredNumber(value.binWidth, "binWidth", { min: 1, max: LIMITS.magnitude, integer: true });
  const markValue = requiredNumber(value.markValue, "markValue", { min: 1, max: LIMITS.count, integer: true });
  const counts = requireList(value.counts, "counts", { ...LIMITS.counts, noun: "bin counts" }).map((count, index) => {
    const checked = requiredNumber(count, `counts[${index}]`, { min: 0, max: LIMITS.count, integer: true });
    if (checked % markValue) throw new TypeError(`counts[${index}] ${checked} is not a whole number of balls at ${markValue} per ball; choose a markValue that divides every count`);
    if (checked / markValue > LIMITS.balls) throw new TypeError(`counts[${index}] needs ${checked / markValue} balls, above ${LIMITS.balls}; choose a larger markValue that divides every count`);
    return checked;
  });
  if (!counts.some(Boolean)) throw new TypeError("At least one bin must have observations");
  const target = requiredNumber(value.target, "target", { min: start + binWidth, max: start + (counts.length - 1) * binWidth });
  if ((target - start) % binWidth) throw new TypeError("target must sit at an interior bin boundary");
  const targetLabel = requiredText(value.targetLabel, "targetLabel", { max: LIMITS.targetLabel });
  return { ...presentationText(value), label, unit, countLabel, start, binWidth, target, targetLabel, markValue, counts };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutGaltonBoard(parameters, measureText, options, localize);
  return { body: React.createElement(GaltonBoardBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
