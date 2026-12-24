import React from "react";
import {
  englishLabels,
  PLOT_STYLE_OPTIONS,
  NUMERIC_AXIS_SCHEMA,
  STABLE_RESPONSE_PROPERTIES,
  validNumericAxis,
  requiredNumber,
  requiredText,
  requireObject,
  requireList,
  requireDistinctText,
  presentationText,
  presentationInstruction,
} from "svgdiagram-ai/kit";
import {
  BulletBody,
  layoutBullet,
} from "./bullet-rows-range-bands-target-markers.jsx";
export const id = "bullet-rows-range-bands-target-markers";
export const systemInstruction = `Show one to eight actual-versus-target measures as horizontal bullet rows. Give axis with label (1–24) and optional unit (1–12). Supply one to three common named bands, each label 1–24 and positive end boundary in strictly increasing order; the first begins at zero, each next begins at the previous end. Give distinct bars with label 1–28, numeric nonnegative value (actual) and target, both within the final band boundary. Preserve supplied values, targets, boundaries, labels and order. Never infer targets or performance bands, invent numbers or use incomparable scales. The actual bar is thin, the target is a perpendicular marker, and neutral band tones convey ranges, not good/bad judgments. ${presentationInstruction("that names the measured targets")}`;
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    axis: NUMERIC_AXIS_SCHEMA,
    bands: {
      type: "array",
      minItems: 1,
      maxItems: 3,
      items: {
        type: "object",
        properties: {
          label: { type: "string", minLength: 1, maxLength: 24 },
          end: { type: "number", exclusiveMinimum: 0 },
        },
        required: ["label", "end"],
      },
    },
    bars: {
      type: "array",
      minItems: 1,
      maxItems: 8,
      items: {
        type: "object",
        properties: {
          label: { type: "string", minLength: 1, maxLength: 28 },
          value: { type: "number", minimum: 0 },
          target: { type: "number", minimum: 0 },
        },
        required: ["label", "value", "target"],
      },
    },
  },
  required: ["axis", "bands", "bars"],
};
export const options = {
  ...PLOT_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(v) {
  requireObject(v, "parameters");
  requireList(v.bands, "bands", { min: 1, max: 3, noun: "ranges" });
  const bands = v.bands.map((b, i) => {
    requireObject(b, `bands[${i}]`);
    return {
      label: requiredText(b.label, `bands[${i}].label`, { max: 24 }),
      end: requiredNumber(b.end, `bands[${i}].end`),
    };
  });
  if (bands.some((b, i) => b.end <= (i ? bands[i - 1].end : 0)))
    throw new TypeError(
      "bands must have strictly increasing positive boundaries",
    );
  requireDistinctText(
    bands.map((b) => b.label),
    "bands[].label",
  );
  requireList(v.bars, "bars", { min: 1, max: 8, noun: "measures" });
  const bars = v.bars.map((b, i) => {
    requireObject(b, `bars[${i}]`);
    return {
      label: requiredText(b.label, `bars[${i}].label`, { max: 28 }),
      value: requiredNumber(b.value, `bars[${i}].value`, {
        min: 0,
        max: bands.at(-1).end,
      }),
      target: requiredNumber(b.target, `bars[${i}].target`, {
        min: 0,
        max: bands.at(-1).end,
      }),
    };
  });
  requireDistinctText(
    bars.map((b) => b.label),
    "bars[].label",
  );
  return {
    ...presentationText(v),
    axis: validNumericAxis(v.axis, "axis"),
    bands,
    bars,
  };
}
export function render({ title, subtext, ...v }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBullet(v, measureText, options, localize);
  return {
    body: React.createElement(BulletBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}
export default {
  id,
  systemInstruction,
  responseSchema,
  options,
  validate,
  render,
};
