import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText,
  requireAllOrNone, requireDistinctText, requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { InterwovenLatticeBarsBody, layoutInterwovenLatticeBars } from "./framework-interwoven-lattice-bars.jsx";

export const id = "framework-interwoven-lattice-bars";

const LIMITS = Object.freeze({ pillars: 4, label: 26, description: 96, icon: 64 });
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const pillarFields = {
  label: text(LIMITS.label),
  description: text(LIMITS.description),
  icon: text(LIMITS.icon),
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    pillars: {
      type: "array",
      minItems: LIMITS.pillars,
      maxItems: LIMITS.pillars,
      items: {
        type: "object",
        additionalProperties: false,
        properties: pillarFields,
        required: ["label", "icon"],
      },
    },
  },
  required: ["pillars"],
};

export const systemInstruction =
  `Show ${LIMITS.pillars} mutually reinforcing pillars as four rounded stadium bars woven into a 2x2 basket-weave lattice, with flanking callout columns on the left and right. ` +
  "Useful for operating models, growth pillars, governance foundations, capability frameworks or four-part strategies. " +
  `pillars holds exactly ${LIMITS.pillars} entries in the supplied order, placed clockwise from the top left (01 top-left, 02 top-right, 03 bottom-right, 04 bottom-left). ` +
  `Each pillar has a distinct label of 1 to ${LIMITS.label} characters, an optional description of 1 to ${LIMITS.description} characters explaining specifically what that pillar contributes (give descriptions for all four pillars or for none), and one icon id. ` +
  "The basket weave is schematic and shows mutual interdependence only; it never implies rank, sequence, measured weight or one-way causation. Never invent numbers, names or results. " +
  "Icons: a Tabler icon that fits (such as tabler:rocket, tabler:sparkles, tabler:trending-up, tabler:shield-check), or the thesvg-color logo for a named product, company or technology, taking its -light variant when it has one. " +
  presentationInstruction("that names the four-pillar framework");

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const pillars = requireList(value.pillars, "pillars", { min: LIMITS.pillars, max: LIMITS.pillars }).map((pillar, index) => {
    const field = `pillars[${index}]`;
    requireObject(pillar, field);
    requireKnownFields(pillar, field, pillarFields);
    const label = requiredText(pillar.label, `${field}.label`, { max: LIMITS.label });
    const description = optionalText(pillar.description, `${field}.description`, { max: LIMITS.description });
    const icon = requiredIcon(pillar.icon, `${field}.icon`);
    return description !== undefined ? { label, description, icon } : { label, icon };
  });
  requireDistinctText(pillars.map((pillar) => pillar.label), "Pillar labels");
  requireAllOrNone(pillars, "description", "Give a description for every pillar or for none");
  return { ...presentationText(value), pillars };
}

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  iconShape: { ...DESIGN_STYLE_OPTIONS.iconShape, default: "circle" },
  iconSize: DESIGN_STYLE_OPTIONS.iconSize,
  iconPaint: DESIGN_STYLE_OPTIONS.iconPaint,
  iconShell: DESIGN_STYLE_OPTIONS.iconShell,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function render(parameters, { measureText, options: styleOptions }) {
  const layout = layoutInterwovenLatticeBars(parameters, measureText, styleOptions);
  return {
    body: React.createElement(InterwovenLatticeBarsBody, { layout, icons: parameters.pillars.map((pillar) => pillar.icon) }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, responseSchema, systemInstruction, options, validate, render };
