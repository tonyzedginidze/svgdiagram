import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { CylindricalBatteryBody, layoutCylindricalBattery } from "./chart-cylindrical-battery-levels.jsx";

export const id = "chart-cylindrical-battery-levels";

const LIMITS = Object.freeze({
  bars: [3, 5],
  label: 24,
  description: 108,
});

export const systemInstruction = `Compare ${LIMITS.bars[0]}–${LIMITS.bars[1]} percentage levels (0–100%) as upright 3D cylindrical glass-cased battery cells on a shared 0–100% vertical scale, each with its percentage readout above and a title and description card below. It suits infrastructure readiness across sites, capacity utilization, project completion stages, battery or reserve levels, and adoption benchmarks. bars holds ${LIMITS.bars[0]}–${LIMITS.bars[1]} items in display order from left to right. Each bar has label (up to ${LIMITS.label} characters), description (concise context up to ${LIMITS.description} characters), and progressPercent (a finite number from 0 to 100 in percentage points, where 50 means 50% and 0.5 means 0.5%; never pass fractions like 0.5 for 50% and never invent numbers). ${presentationInstruction("that names what the percentage levels measure")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const barSchema = {
  type: "object",
  properties: {
    label: textSchema(LIMITS.label),
    description: textSchema(LIMITS.description),
    progressPercent: { type: "number", minimum: 0, maximum: 100, description: "Percentage points on a 0–100 scale, where 50 means 50%." },
  },
  required: ["label", "description", "progressPercent"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    bars: { type: "array", items: barSchema, minItems: LIMITS.bars[0], maxItems: LIMITS.bars[1] },
  },
  required: ["bars"],
  additionalProperties: false,
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);
  requireList(v.bars, "bars", { min: LIMITS.bars[0], max: LIMITS.bars[1], noun: "battery bars" });
  const bars = v.bars.map((bar, index) => {
    const field = `bars[${index}]`;
    requireObject(bar, field);
    requireKnownFields(bar, field, barSchema.properties);
    return {
      label: requiredText(bar.label, `${field}.label`, { max: LIMITS.label }),
      description: requiredText(bar.description, `${field}.description`, { max: LIMITS.description }),
      progressPercent: requiredNumber(bar.progressPercent, `${field}.progressPercent`, { min: 0, max: 100 }),
    };
  });
  requireDistinctText(bars.map((bar) => bar.label), "bars.label");
  return {
    ...presentationText(v),
    bars,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutCylindricalBattery(parameters, measureText, renderOptions, localize);
  return {
    body: React.createElement(CylindricalBatteryBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
