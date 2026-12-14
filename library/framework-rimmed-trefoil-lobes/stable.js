import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { RimmedTrefoilBody, layoutRimmedTrefoil } from "./framework-rimmed-trefoil-lobes.jsx";

export const id = "framework-rimmed-trefoil-lobes";

const LIMITS = Object.freeze({ pillars: 3, label: 22, description: 90, center: 20 });

export const systemInstruction =
  "Show a framework of exactly three equal pillars that together make one whole as a thick rounded-triangle solid: a bevelled rim around three raised lobes, one per pillar, " +
  "split by curved seams that sweep from a central hub to the corners. Each lobe shows its pillar's icon and label, and each pillar's description sits on a card beside the solid. " +
  "Suits people, process and technology; desirability, feasibility and viability; environmental, social and governance; three strategic priorities, brand values or capabilities. " +
  `Give exactly ${LIMITS.pillars} pillars, in the order the request names them; the first sits on the back lobe and the rest follow clockwise. ` +
  `Each pillar has a label of 1 to ${LIMITS.label} characters (one to three words), a description of 1 to ${LIMITS.description} characters saying specifically what that pillar covers or contributes, and a fitting icon. ` +
  `Optionally give center, 1 to ${LIMITS.center} characters, naming the whole the three pillars make (such as Innovation or Customer value); omit it when the request names no such whole. ` +
  "Use the request's facts and your own knowledge to make the descriptions specific. The equal lobes show belonging and balance only, never order, weight or share; never invent numbers, percentages or dates. " +
  "Icons: a fitting Tabler icon such as tabler:users, tabler:settings, tabler:cpu, tabler:leaf, tabler:shield-check or tabler:coins, " +
  "or a supported thesvg-color logo (its -light variant when available) for a named product, company or technology. " +
  presentationInstruction("that names the framework");

const pillarProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: { type: "string", minLength: 1, maxLength: LIMITS.center, description: "The whole the three pillars make, shown on the hub. Omit when the request names none." },
    pillars: {
      type: "array",
      minItems: LIMITS.pillars,
      maxItems: LIMITS.pillars,
      items: { type: "object", additionalProperties: false, properties: pillarProperties, required: ["label", "description", "icon"] },
    },
  },
  required: ["pillars"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validPillar(pillar, index) {
  const path = `pillars[${index}]`;
  requireObject(pillar, path);
  requireKnownFields(pillar, path, pillarProperties);
  return {
    label: requiredText(pillar.label, `${path}.label`, { max: LIMITS.label }),
    description: requiredText(pillar.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(pillar.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const pillars = requireList(value.pillars, "pillars", { min: LIMITS.pillars, max: LIMITS.pillars, noun: "pillars" }).map(validPillar);
  requireDistinctText(pillars.map((pillar) => pillar.label), "pillar labels");
  const center = optionalText(value.center, "center", { max: LIMITS.center });
  return { ...presentationText(value), ...(center !== undefined && { center }), pillars };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutRimmedTrefoil(parameters, measureText, options);
  return {
    body: React.createElement(RimmedTrefoilBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
