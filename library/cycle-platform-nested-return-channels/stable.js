import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { NestedReturnChannelsBody, layoutNestedReturnChannels } from "./cycle-platform-nested-return-channels.jsx";

export const id = "cycle-platform-nested-return-channels";

// The smallest value must be at least one part in minShareOf of the largest, or its channel draws as a hairline.
const LIMITS = Object.freeze({ loops: { min: 3, max: 5 }, label: 20, description: 70, prefix: 3, suffix: 12, minShareOf: 10 });

export const systemInstruction = `Show a linear flow crossing a thick round platform with ${LIMITS.loops.min} to ${LIMITS.loops.max} nested return loops cut into its top as channels: the inlet channel enters from the left, the outlet channel leaves on the right, and each loop branches off after the center and returns material to the inlet side, the innermost loop the tightest and the outermost the widest. Every channel is as wide as its amount on one shared scale. Use for circular economy material loops (share, repair, refurbish, recycle), customer retention loops around acquisition and churn, capital recycled through a fund, or water reuse in a plant.
Give inlet, the amount entering the linear path, with a label of 1 to ${LIMITS.label} characters, a finite value above zero and a description of 1 to ${LIMITS.description} characters. Give loops from the innermost (tightest) to the outermost (widest), each with a distinct label of 1 to ${LIMITS.label} characters, a finite value above zero for the amount it returns and a description of 1 to ${LIMITS.description} characters saying specifically what that loop does. Give outlet, the amount that leaves the system, with the same fields. Every value is in one common quantity and unit, and the smallest is at least 1/${LIMITS.minShareOf} of the largest. Optional prefix of 1 to ${LIMITS.prefix} characters is the common currency marker; optional suffix of 1 to ${LIMITS.suffix} characters is the common unit. Values come only from the request; never invent, round or estimate numbers.
${presentationInstruction("that names the system and its loops")}`;

const flowProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0 },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};
const flowSchema = { type: "object", additionalProperties: false, properties: flowProperties, required: ["label", "value", "description"] };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    inlet: flowSchema,
    loops: { type: "array", minItems: LIMITS.loops.min, maxItems: LIMITS.loops.max, items: flowSchema },
    outlet: flowSchema,
  },
  required: ["inlet", "loops", "outlet"],
};

export const options = Object.fromEntries(["colors", "palette", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validFlow(flow, path) {
  requireObject(flow, path);
  requireKnownFields(flow, path, flowProperties);
  if (!Number.isFinite(flow.value) || flow.value <= 0) throw new TypeError(`${path}.value must be a finite number above zero`);
  return {
    label: requiredText(flow.label, `${path}.label`, { max: LIMITS.label }),
    value: flow.value,
    description: requiredText(flow.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const inlet = validFlow(value.inlet, "inlet"), outlet = validFlow(value.outlet, "outlet");
  const loops = requireList(value.loops, "loops", { ...LIMITS.loops, noun: "loops" }).map((loop, index) => validFlow(loop, `loops[${index}]`));
  requireDistinctText([inlet, ...loops, outlet].map((flow) => flow.label), "inlet, loop and outlet labels");
  const values = [inlet, ...loops, outlet].map((flow) => flow.value), largest = Math.max(...values);
  if (Math.min(...values) * LIMITS.minShareOf < largest) throw new TypeError(`every value must be at least 1/${LIMITS.minShareOf} of the largest, or its channel is too thin to draw at the shared scale`);
  const fields = {};
  for (const key of ["prefix", "suffix"]) {
    const text = optionalText(value[key], key, { max: LIMITS[key] });
    if (text !== undefined) fields[key] = text;
  }
  return { ...presentationText(value), ...fields, inlet, loops, outlet };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutNestedReturnChannels(parameters, measureText, options, localize);
  return { body: React.createElement(NestedReturnChannelsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
