import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireList, requireObject, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { CarrotStickBody, KINDS, layoutCarrotStick } from "./chart-carrot-stick-levers.jsx";

export const id = "chart-carrot-stick-levers";

const LIMITS = Object.freeze({ bars: [3, 8], label: 32, heading: 28, valueLabel: 40, unit: 12 });

export const systemInstruction = `Show levers that each moved one outcome, split into incentives drawn as carrots on the right and penalties or mandates drawn as sticks on the left, each object as long as its measured effect on one shared scale, ranked from the largest effect down. It suits adoption programs, behaviour-change policies, compliance drives, sales-team motivation or public-health campaigns. Give leftLabel and rightLabel, each 1–${LIMITS.heading} characters, naming the stick side (penalties or mandates) and the carrot side (incentives) in the request's terms. Give valueLabel (1–${LIMITS.valueLabel} characters), what the effect measures, such as Lift in weekly adoption, and optionally unit (1–${LIMITS.unit} characters), such as pp or %. Give three to eight bars, ordered from the largest value to the smallest, with at least one carrot and one stick. Each bar has a distinct label of 1–${LIMITS.label} characters, a kind (carrot for an incentive or reward, stick for a penalty, restriction or mandate) and a value, its measured effect as a positive number on the shared unit. Take every value from the request; never invent an effect or infer one from descriptive wording. ${presentationInstruction("that names the outcome the levers moved")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    leftLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    rightLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    bars: {
      type: "array",
      minItems: LIMITS.bars[0],
      maxItems: LIMITS.bars[1],
      items: {
        type: "object",
        properties: {
          label: { type: "string", minLength: 1, maxLength: LIMITS.label },
          kind: { type: "string", enum: KINDS },
          value: { type: "number", exclusiveMinimum: 0 },
        },
        required: ["label", "kind", "value"],
      },
    },
  },
  required: ["leftLabel", "rightLabel", "valueLabel", "bars"],
};

export const options = {};

function validBars(bars) {
  requireList(bars, "bars", { min: LIMITS.bars[0], max: LIMITS.bars[1], noun: "bars" });
  const valid = bars.map((bar, index) => {
    const at = `bars[${index}]`;
    requireObject(bar, at);
    const value = requiredNumber(bar.value, `${at}.value`, { min: 0 });
    if (value === 0) throw new TypeError(`${at}.value must be a positive measured effect`);
    return { label: requiredText(bar.label, `${at}.label`, { max: LIMITS.label }), kind: requireChoice(bar.kind, `${at}.kind`, KINDS), value };
  });
  valid.forEach((bar, index) => {
    if (index && bar.value > valid[index - 1].value) throw new TypeError(`bars must run from the largest value to the smallest: bars[${index}] is larger than bars[${index - 1}]`);
  });
  KINDS.forEach((kind) => {
    if (!valid.some((bar) => bar.kind === kind)) throw new TypeError(`bars need at least one ${kind}`);
  });
  requireDistinctText(valid.map((bar) => bar.label), "Bar labels");
  return valid;
}

export function validate(value) {
  requireObject(value, "parameters");
  const leftLabel = requiredText(value.leftLabel, "leftLabel", { max: LIMITS.heading });
  const rightLabel = requiredText(value.rightLabel, "rightLabel", { max: LIMITS.heading });
  requireDistinctText([leftLabel, rightLabel], "leftLabel and rightLabel");
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  return {
    ...presentationText(value),
    leftLabel,
    rightLabel,
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    ...(unit === undefined ? {} : { unit }),
    bars: validBars(value.bars),
  };
}

export function render({ title, subtext, ...parameters }, { measureText, label: localize = englishLabels }) {
  const layout = layoutCarrotStick(parameters, measureText, localize);
  return {
    body: React.createElement(CarrotStickBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
