import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import {
  LotusBloomPetalsBody,
  layoutLotusBloomPetals,
} from "./framework-lotus-bloom-petals.jsx";

export const id = "framework-lotus-bloom-petals";

const LIMITS = Object.freeze({
  pillars: [4, 6],
  title: 24,
  description: 96,
  center: 24,
});

export const systemInstruction = `Show a holistic framework as a symmetrical lotus bloom of 4 or 6 curved, overlapping pointed petals fanning upward from a shared stem origin (an even count split equally between left and right sides), paired with icon-badged flanking callout blocks and an optional unifying base label. It suits capability frameworks, brand pillars, customer experience models, and balanced strategic dimensions.
pillars holds 4 or 6 items (first half on the left from top to bottom; second half on the right from top to bottom). Each pillar has title (short 1–3 word heading, up to ${LIMITS.title} characters), description (concise explanation, up to ${LIMITS.description} characters), and icon (a fitting Tabler icon such as tabler:bulb, tabler:messages, tabler:users, tabler:settings, tabler:database, or tabler:puzzle).
Optional center names the unifying foundation or core theme beneath the bloom (up to ${LIMITS.center} characters). Never invent numbers, dates, or metrics. ${presentationInstruction("that names the framework or pillars")}`;

const pillarSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string", minLength: 1, maxLength: LIMITS.title },
    description: { type: "string", minLength: 1, maxLength: LIMITS.description },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["title", "description", "icon"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: { type: "string", minLength: 1, maxLength: LIMITS.center },
    pillars: {
      type: "array",
      minItems: LIMITS.pillars[0],
      maxItems: LIMITS.pillars[1],
      items: pillarSchema,
    },
  },
  required: ["pillars"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);

  const center = optionalText(value.center, "center", { max: LIMITS.center });
  const rawPillars = requireList(value.pillars, "pillars", {
    min: LIMITS.pillars[0],
    max: LIMITS.pillars[1],
    noun: "lotus framework pillars",
  });
  if (rawPillars.length % 2 !== 0) {
    throw new TypeError("pillars must contain an even number of items (4 or 6) for left-right lotus symmetry");
  }
  const pillars = rawPillars.map((pillar, index) => {
    const field = `pillars[${index}]`;
    requireObject(pillar, field);
    requireKnownFields(pillar, field, pillarSchema.properties);
    return {
      title: requiredText(pillar.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(pillar.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(pillar.icon, `${field}.icon`),
    };
  });
  requireDistinctText(pillars.map((p) => p.title), "pillars.title");

  return {
    ...presentationText(value),
    ...(center !== undefined ? { center } : {}),
    pillars,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutLotusBloomPetals(parameters, measureText, renderOptions);
  return {
    body: React.createElement(LotusBloomPetalsBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
