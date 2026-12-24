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
  requiredExactText,
  requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { LossCascadeBody, cascadeLevels, layoutLossCascade } from "./chart-loss-cascade-stair-ghost-blocks.jsx";

export const id = "chart-loss-cascade-stair-ghost-blocks";

// smallestShare: a loss shorter than this share of the starting total would be a sliver too thin to see as its own block.
const LIMITS = Object.freeze({ stages: { min: 3, max: 4 }, losses: { min: 2, max: 12 }, perStage: 4, label: 24, rateLabel: 14, lossLabel: 18, overallLabel: 12, suffix: 10, smallestShare: 1 / 150 });

export const systemInstruction =
  `Show a whole reduced stage by stage by named losses, drawn as ${LIMITS.stages.min}–${LIMITS.stages.max} slabs stacked into a stair on one scale: the base slab is the starting total, each slab above keeps what the one below kept minus that stage's losses, and every loss stands cut away beside it as a dashed block of exactly its length. ` +
  "Suits overall equipment effectiveness (planned production time, run time, net run time, fully productive time with availability, performance and quality losses), paid hours down to billable hours, energy generated down to energy delivered, and gross bookings down to collected revenue. The renderer derives every level's amount, each stage's kept share and the overall share; never supply them. " +
  `Give stages from the whole upward, with distinct labels of 1–${LIMITS.label} characters naming what is left at that level. The first stage carries value: the supplied starting total, above zero, and no rateLabel; every later stage carries rateLabel: 1–${LIMITS.rateLabel} characters naming the share it keeps of the level below (such as Availability), and no value. ` +
  `Give losses in the order to draw them, ${LIMITS.losses.min}–${LIMITS.losses.max} in all and 1–${LIMITS.perStage} for each later stage: label of 1–${LIMITS.lossLabel} characters, stage: the exact label of the later stage whose level the loss reduces, and value: the supplied amount lost, above zero. ` +
  `Every stage's losses must add up to less than the level below it. overallLabel names the share of the starting total kept at the top level in 1–${LIMITS.overallLabel} characters (such as OEE). suffix is the common unit of every amount, 1–${LIMITS.suffix} characters such as min, h or MWh; convert mixed units exactly. Keep supplied labels, order and values exactly; never invent, round, merge or reorder losses. ` +
  presentationInstruction("that names the whole and where it goes");

const stageProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0, description: "The supplied starting total, on the first stage only." },
  rateLabel: { type: "string", minLength: 1, maxLength: LIMITS.rateLabel, description: "Name of the share this stage keeps of the level below, on every later stage only." },
};

const lossProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.lossLabel },
  stage: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Exact label of the later stage whose level this loss reduces." },
  value: { type: "number", exclusiveMinimum: 0, description: "The supplied amount lost, in the common unit." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: LIMITS.stages.min,
      maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["label"] },
    },
    losses: {
      type: "array",
      minItems: LIMITS.losses.min,
      maxItems: LIMITS.losses.max,
      items: { type: "object", additionalProperties: false, properties: lossProperties, required: ["label", "stage", "value"] },
    },
    overallLabel: { type: "string", minLength: 1, maxLength: LIMITS.overallLabel, description: "Name of the share of the starting total kept at the top level." },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix, description: "The common unit of every amount." },
  },
  required: ["stages", "losses", "overallLabel", "suffix"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

const positive = (value, field) => {
  requiredNumber(value, field, { min: 0 });
  if (!(value > 0)) throw new TypeError(`${field} must be above zero`);
  return value;
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "levels" }).map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageProperties);
    const label = requiredText(stage.label, `${field}.label`, { max: LIMITS.label });
    if (!index) {
      if (stage.rateLabel !== undefined) throw new TypeError("stages[0].rateLabel must be omitted: the starting total keeps no share of a level below");
      return { label, value: positive(stage.value, `${field}.value`) };
    }
    if (stage.value !== undefined) throw new TypeError(`${field}.value must be omitted: every later level is derived from the losses`);
    return { label, rateLabel: requiredText(stage.rateLabel, `${field}.rateLabel`, { max: LIMITS.rateLabel }) };
  });
  requireDistinctText(stages.map((stage) => stage.label), "stage labels");
  requireDistinctText(stages.slice(1).map((stage) => stage.rateLabel), "stage rate labels");
  const later = stages.slice(1).map((stage) => stage.label);
  const losses = requireList(value.losses, "losses", { ...LIMITS.losses, noun: "losses" }).map((loss, index) => {
    const field = `losses[${index}]`;
    requireObject(loss, field);
    requireKnownFields(loss, field, lossProperties);
    const stage = requiredExactText(loss.stage, `${field}.stage`, { max: LIMITS.label });
    if (!later.includes(stage)) throw new TypeError(`${field}.stage must be the exact label of a later stage: ${later.join(", ")}`);
    return { label: requiredText(loss.label, `${field}.label`, { max: LIMITS.lossLabel }), stage, value: positive(loss.value, `${field}.value`) };
  });
  later.forEach((stage) => {
    const count = losses.filter((loss) => loss.stage === stage).length;
    if (count < 1 || count > LIMITS.perStage) throw new TypeError(`Stage "${stage}" needs 1–${LIMITS.perStage} losses, not ${count}`);
    requireDistinctText(losses.filter((loss) => loss.stage === stage).map((loss) => loss.label), `loss labels of stage "${stage}"`);
  });
  const levels = cascadeLevels(stages, losses);
  levels.forEach((level, index) => {
    if (!(level.amount > 0)) throw new TypeError(`The losses of stage "${stages[index].label}" must add up to less than the level below it`);
  });
  losses.forEach((loss, index) => {
    if (loss.value < stages[0].value * LIMITS.smallestShare) throw new TypeError(`losses[${index}].value is too small to draw beside the starting total: at least 1/${Math.round(1 / LIMITS.smallestShare)} of it`);
  });
  return {
    ...presentationText(value),
    stages,
    losses,
    overallLabel: requiredText(value.overallLabel, "overallLabel", { max: LIMITS.overallLabel }),
    suffix: requiredText(value.suffix, "suffix", { max: LIMITS.suffix }),
  };
}

export function render({ title, subtext, ...cascade }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutLossCascade(cascade, measureText, options, localize);
  return { body: React.createElement(LossCascadeBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
