import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredIcon, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { QuarteredShieldBody, layoutQuarteredShield } from "./framework-quartered-shield-plates.jsx";

export const id = "framework-quartered-shield-plates";

const LIMITS = Object.freeze({ pillars: 4, title: 24, description: 84, valueLabel: 40, value: { min: 0, max: 100 } });

export const systemInstruction = `Show four parallel pillars of one protection or readiness model as a solid shield quartered into four raised plates, one pillar each, every plate filled from its base to that pillar's supplied percentage, with its icon and value on the plate and its title and description in a callout beside the shield. It suits security program functions by control coverage, compliance domains by audit readiness, continuity areas by plan completion or brand safeguards by rollout.
Give valueLabel (1 to ${LIMITS.valueLabel} characters) naming what every percentage measures, such as the share of planned controls in place. Give exactly ${LIMITS.pillars} pillars in reading order: top left, top right, bottom left, bottom right. Each has a distinct title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what that pillar covers and where it stands, one icon id (a Tabler icon that fits, such as tabler:radar, tabler:lock, tabler:eye, tabler:urgent, tabler:shield-check, tabler:file-certificate, or the thesvg-color logo of a named product, taking its -light variant when it has one) and value, its percentage from ${LIMITS.value.min} to ${LIMITS.value.max}, where 45 means 45%. Take every value from the request and never invent one; plate position implies no rank or sequence.
${presentationInstruction("that names what the shield protects and what is measured")}`;

const pillarProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
  value: { type: "number", minimum: LIMITS.value.min, maximum: LIMITS.value.max, description: "Percentage on the 0 to 100 scale: 45 means 45%." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    pillars: {
      type: "array", minItems: LIMITS.pillars, maxItems: LIMITS.pillars,
      items: { type: "object", additionalProperties: false, properties: pillarProperties, required: ["title", "description", "icon", "value"] },
    },
  },
  required: ["valueLabel", "pillars"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validPillar(pillar, index) {
  const path = `pillars[${index}]`;
  requireObject(pillar, path);
  requireKnownFields(pillar, path, pillarProperties);
  return {
    title: requiredText(pillar.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(pillar.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(pillar.icon, `${path}.icon`),
    value: requiredNumber(pillar.value, `${path}.value`, LIMITS.value),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const pillars = requireList(value.pillars, "pillars", { min: LIMITS.pillars, max: LIMITS.pillars, noun: "pillars" }).map(validPillar);
  requireDistinctText(pillars.map((pillar) => pillar.title), "pillar titles");
  return { ...presentationText(value), valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }), pillars };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutQuarteredShield(parameters, measureText, options, localize);
  return { body: React.createElement(QuarteredShieldBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
