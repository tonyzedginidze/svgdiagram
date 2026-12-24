import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, optionalUnit, presentationInstruction, presentationText,
  requireAllOrNone, requireDistinctText, requireKnownFields, requireList, requireObject, requiredIcon, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ShoppingCartBarsBody, layoutShoppingCartBars } from "./chart-shopping-cart-bars.jsx";

export const id = "chart-shopping-cart-bars";

const LIMITS = Object.freeze({ bars: { min: 3, max: 5 }, label: 24, description: 72, unit: 16 });

export const systemInstruction = `Compare ${LIMITS.bars.min} to ${LIMITS.bars.max} nonnegative quantities on a shared zero-based scale as vertical columns standing inside realistic wire-frame shopping carts along one floor, with left elevation ticks, an icon badge and exact formatted value for each column, and labels beneath each cart. Use for average order value by channel, spend by category, unit volume by storefront, procurement totals by department, or basket metrics across segments.
Give ${LIMITS.bars.min} to ${LIMITS.bars.max} bars in the request's order, never sorting unless asked. Each bar has a label of 1 to ${LIMITS.label} characters, value as the supplied nonnegative finite number (0 is valid; use only supplied numbers and never invent, estimate, or round them), one icon id (a Tabler icon such as tabler:world, tabler:device-mobile, tabler:building-store, tabler:sparkles, tabler:package or a thesvg-color logo using its -light variant when it has one), and an optional description of 1 to ${LIMITS.description} characters saying specifically what that bar represents (supply description for every bar or for none). Give unit (1 to ${LIMITS.unit} characters, such as $, %, k, USD, or orders) only when the request names a common unit or currency.
${presentationInstruction("that names what the columns compare")}`;

const barProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", minimum: 0, description: "Supplied nonnegative quantity on the chart's shared scale; 0 sits flat on the basket floor." },
  icon: { type: "string", minLength: 1, maxLength: 64 },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    bars: {
      type: "array",
      minItems: LIMITS.bars.min,
      maxItems: LIMITS.bars.max,
      items: {
        type: "object",
        additionalProperties: false,
        properties: barProperties,
        required: ["label", "value", "icon"],
      },
    },
  },
  required: ["bars"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validBar(bar, index) {
  const path = `bars[${index}]`;
  requireObject(bar, path);
  requireKnownFields(bar, path, barProperties);
  const description = optionalText(bar.description, `${path}.description`, { max: LIMITS.description });
  return {
    label: requiredText(bar.label, `${path}.label`, { max: LIMITS.label }),
    value: requiredNumber(bar.value, `${path}.value`, { min: 0 }),
    icon: requiredIcon(bar.icon, `${path}.icon`),
    ...(description !== undefined && { description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  const bars = requireList(value.bars, "bars", { ...LIMITS.bars, noun: "bars" }).map(validBar);
  requireDistinctText(bars.map((bar) => bar.label), "bar labels");
  requireAllOrNone(bars, "description", "Give a description on every bar or on none");
  return {
    ...presentationText(value),
    ...(unit !== undefined && { unit }),
    bars,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutShoppingCartBars(parameters, measureText, options, localize);
  return { body: React.createElement(ShoppingCartBarsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
