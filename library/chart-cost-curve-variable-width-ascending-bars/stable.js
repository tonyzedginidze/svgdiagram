import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  DESIGN_STYLE_OPTIONS,
  NUMERIC_AXIS_SCHEMA,
  presentationText,
  presentationInstruction,
  requireKnownFields,
  requireList,
  requiredText,
  requiredNumber,
  requireDistinctText,
  validNumericAxis,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { layoutCostCurve, CostCurveBody } from "./chart-cost-curve-variable-width-ascending-bars.jsx";

export const id = "chart-cost-curve-variable-width-ascending-bars";

const LIMITS = Object.freeze({ bars: { min: 4, max: 16 }, label: 24, referenceLabel: 16, keyLabel: 24 });

const REFERENCE_PROPERTIES = Object.freeze({
  value: { type: "number" },
  label: { type: "string", minLength: 1, maxLength: LIMITS.referenceLabel },
  belowLabel: { type: "string", minLength: 1, maxLength: LIMITS.keyLabel },
  aboveLabel: { type: "string", minLength: 1, maxLength: LIMITS.keyLabel },
});

const BAR_PROPERTIES = Object.freeze({
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  width: { type: "number", exclusiveMinimum: 0 },
  value: { type: "number" },
});

export const systemInstruction = `Show a cost curve: ${LIMITS.bars.min}–${LIMITS.bars.max} items drawn as adjacent bars sorted from the lowest to the highest value, each bar as wide as its supplied quantity, so the cumulative quantity runs along the horizontal axis and the height is the per-unit value. It suits supply curves of mines, plants, suppliers or data centres by capacity and unit cost, marginal abatement or savings curves of measures by potential and cost per unit (negative costs are savings and fall below zero), and sourcing or procurement curves of suppliers by volume and price. xAxis names the cumulative quantity (label up to 24 characters, such as Cumulative capacity, and optional unit up to 12, such as Mt or MWh); yAxis names the per-unit value (label up to 24, such as Cash cost, and optional unit up to 12, such as $/t). Keep the request's units whole, including a per-unit part such as /t or /lb; the unit follows each number, so a unit that is only a currency symbol becomes its code, such as USD. Write axis labels and the reference line's labels in the request's language. Each bar has a distinct label up to ${LIMITS.label} characters, a positive finite width in the xAxis unit and a finite value in the yAxis unit, which may be zero or negative. Bars may be supplied in any order; the drawing sorts them by value and keeps the supplied order for ties. Optional referenceLine is one supplied reference value drawn as a horizontal line, such as a market price, carbon price or budget ceiling: its value in the yAxis unit, label (up to ${LIMITS.referenceLabel} characters, such as Market price) naming the line, belowLabel (up to ${LIMITS.keyLabel}) saying what the bars at or below the line mean, such as Profitable at this price or Below the carbon price, and aboveLabel (up to ${LIMITS.keyLabel}) saying what the bars above it mean, such as Loss-making. Never invent quantities, values or a reference line: every number comes from the request. ${presentationInstruction("that names the curve's subject")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    xAxis: NUMERIC_AXIS_SCHEMA,
    yAxis: NUMERIC_AXIS_SCHEMA,
    bars: {
      type: "array",
      items: { type: "object", properties: BAR_PROPERTIES, required: ["label", "width", "value"], additionalProperties: false },
      minItems: LIMITS.bars.min,
      maxItems: LIMITS.bars.max,
    },
    referenceLine: { type: "object", properties: REFERENCE_PROPERTIES, required: ["value", "label", "belowLabel", "aboveLabel"], additionalProperties: false },
  },
  required: ["xAxis", "yAxis", "bars"],
  additionalProperties: false,
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Accent", optional: true },
};

function validReference(value) {
  requireKnownFields(value, "referenceLine", REFERENCE_PROPERTIES);
  const reference = {
    value: requiredNumber(value.value, "referenceLine.value"),
    label: requiredText(value.label, "referenceLine.label", { max: LIMITS.referenceLabel }),
    belowLabel: requiredText(value.belowLabel, "referenceLine.belowLabel", { max: LIMITS.keyLabel }),
    aboveLabel: requiredText(value.aboveLabel, "referenceLine.aboveLabel", { max: LIMITS.keyLabel }),
  };
  requireDistinctText([reference.belowLabel, reference.aboveLabel], "referenceLine.belowLabel and referenceLine.aboveLabel");
  return reference;
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const xAxis = validNumericAxis(value.xAxis, "xAxis");
  const yAxis = validNumericAxis(value.yAxis, "yAxis");
  requireList(value.bars, "bars", { ...LIMITS.bars, noun: "bars" });
  const bars = value.bars.map((bar, i) => {
    requireKnownFields(bar, `bars[${i}]`, BAR_PROPERTIES);
    const width = requiredNumber(bar.width, `bars[${i}].width`);
    if (!(width > 0)) throw new TypeError(`bars[${i}].width must be positive: a bar needs a quantity to have a width`);
    return {
      label: requiredText(bar.label, `bars[${i}].label`, { max: LIMITS.label }),
      width,
      value: requiredNumber(bar.value, `bars[${i}].value`),
    };
  });
  requireDistinctText(bars.map((bar) => bar.label), "bars[].label");
  requiredNumber(sumAmounts(bars.map((bar) => bar.width)), "the total of bars[].width");
  return { ...presentationText(value), xAxis, yAxis, bars, ...(value.referenceLine !== undefined && { referenceLine: validReference(value.referenceLine) }) };
}

export function render({ title, subtext, ...parameters }, { measureText, options, theme, label: localize = englishLabels }) {
  const layout = layoutCostCurve(parameters, measureText, options, localize);
  return {
    body: React.createElement(CostCurveBody, { layout, accent: options.accent ?? theme.colors.accent }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
