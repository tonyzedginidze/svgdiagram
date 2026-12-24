import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireKnownFields, requireList, requiredExactText,
} from "svgdiagram-ai/kit";
import { FreightResponsibilityBody, layoutFreightResponsibility } from "./logistics-freight-responsibility.jsx";

export const id = "logistics-freight-responsibility";
const LIMITS = { stop: 22, party: 23, legs: 6 };
const MODES = ["road", "rail", "sea"];
const legsFields = {
  from: {"type": "string", "minLength": 1, "maxLength": LIMITS.stop},
  to: {"type": "string", "minLength": 1, "maxLength": LIMITS.stop},
  kind: { type: "string", enum: MODES },
  payer: {"type": "string", "minLength": 1, "maxLength": LIMITS.party},
  riskHolder: {"type": "string", "minLength": 1, "maxLength": LIMITS.party},
};
export const systemInstruction = `Draw a contiguous shipment chain, with a vehicle above each leg and separate bands for freight cost and cargo risk. It suits consignments with stated responsibilities across road, rail and sea handovers. Supply 1–${LIMITS.legs} legs in travel order, each with exact from and to handover names up to ${LIMITS.stop} characters, kind (${MODES.join(", ")}), payer and riskHolder (each an exact named party up to ${LIMITS.party} characters). Each leg moves between distinct points. One leg’s destination is the next leg’s origin as written. Adjacent identical responsibilities form one continuous band. Widths carry no distance, time or cost magnitude. Use the explicitly supplied agreement; do not infer legal terms, rates or responsibilities. ${presentationInstruction("that names the shipment route and handovers")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    legs: { type: "array", minItems: 1, maxItems: LIMITS.legs, items: { type: "object", additionalProperties: false, properties: legsFields, required: Object.keys(legsFields) } },
  },
  required: ["legs"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const legs = requireList(input.legs, "legs", { min: 1, max: LIMITS.legs, noun: "legs" }).map((item, i) => {
    const field = `legs[${i}]`;
    requireKnownFields(item, field, legsFields);
    return {
      from: requiredExactText(item.from, field + ".from", { max: LIMITS.stop }),
      to: requiredExactText(item.to, field + ".to", { max: LIMITS.stop }),
      kind: requireChoice(item.kind, field + ".kind", MODES),
      payer: requiredExactText(item.payer, field + ".payer", { max: LIMITS.party }),
      riskHolder: requiredExactText(item.riskHolder, field + ".riskHolder", { max: LIMITS.party }),
    };
  });

  for (const [i, { from, to }] of legs.entries()) {
    if (from === to) throw new TypeError(`Leg ${i + 1} must move between distinct handover points`);
    if (i > 0 && legs[i - 1].to !== from) {
      throw new TypeError(`Leg ${i + 1} must begin at the exact destination of leg ${i}`);
    }
  }
  return { ...presentationText(input), legs };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFreightResponsibility(parameters, measureText, options, localize);
  return { body: React.createElement(FreightResponsibilityBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
