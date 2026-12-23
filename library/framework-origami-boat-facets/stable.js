import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { OrigamiBoatBody, layoutOrigamiBoat } from "./framework-origami-boat-facets.jsx";

export const id = "framework-origami-boat-facets";

const LIMITS = Object.freeze({ pillars: { min: 4, max: 4 }, title: 24, description: 80 });

export const systemInstruction = `Show exactly ${LIMITS.pillars.min} parts of one new undertaking as the four folded facets of a paper boat floating on calm water: the sail, the bow flap, the stern flap and the hull's base, each facet carrying one part's icon and leading to its numbered title and description, the first two on the left and the last two on the right. Use for launching an initiative, the parts of a new venture, what a product launch, a new team or a change program needs to set sail.
Copy supplied part names and sequence. The renderer assigns the four shapes and number badges from array position: sail, bow flap, stern flap and hull base. Keep the titles themselves free of added numbering. Each has a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what that part is or delivers, and one icon id: a Tabler icon that fits (such as tabler:flag, tabler:users, tabler:coin, tabler:shield-check, tabler:rocket, tabler:map) or the thesvg-color logo of a named product, taking its -light variant when it has one. Facet sizes are schematic and carry no weight; never invent numbers.
${presentationInstruction("that names what is being launched")}`;

const pillarProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    pillars: { type: "array", minItems: LIMITS.pillars.min, maxItems: LIMITS.pillars.max, items: { type: "object", additionalProperties: false, properties: pillarProperties, required: ["title", "description", "icon"] } },
  },
  required: ["pillars"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validPillar(pillar, index) {
  const path = `pillars[${index}]`;
  requireKnownFields(pillar, path, pillarProperties);
  return {
    title: requiredText(pillar.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(pillar.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(pillar.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const pillars = requireList(value.pillars, "pillars", { ...LIMITS.pillars, noun: "parts" }).map(validPillar);
  requireDistinctText(pillars.map((pillar) => pillar.title), "part titles");
  return { ...presentationText(value), pillars };
}

export function render(parameters, { measureText, options, label }) {
  const layout = layoutOrigamiBoat(parameters, measureText, options, label);
  return { body: React.createElement(OrigamiBoatBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
