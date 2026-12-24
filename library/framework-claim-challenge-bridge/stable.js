import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireKnownFields, requireList, requireDistinctText, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { ClaimChallengeBridgeBody, layoutClaimChallengeBridge } from "./framework-claim-challenge-bridge.jsx";

export const id = "framework-claim-challenge-bridge";
export const systemInstruction = `Show an evidence-backed proposal and challenges to individual reasons in a policy, research or project review. Give the supplied claim (1–72 characters), then 2–3 reasons, each with an exact id (1–18 characters), label (1–31 characters) and supplied evidence (1–63 characters). Give 1–3 challenges, each with the exact reason id as from, a label (1–54 characters) and an optional supplied response (1–59 characters). Each reason has at most one challenge. Preserve wording and relationships. Never infer a rebuttal, count a challenge as an outcome, or claim the evidence proves the proposal. ${presentationInstruction("that names the proposal review")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    claim: {"type": "string", "minLength": 1, "maxLength": 72},
    reasons: {
      "type": "array",
      "minItems": 2,
      "maxItems": 3,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "id": {
            "type": "string",
            "minLength": 1,
            "maxLength": 18
          },
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 31
          },
          "evidence": {
            "type": "string",
            "minLength": 1,
            "maxLength": 63
          }
        },
        "required": [
          "id",
          "label",
          "evidence"
        ]
      }
    },
    challenges: {
      "type": "array",
      "minItems": 1,
      "maxItems": 3,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "from": {
            "type": "string",
            "minLength": 1,
            "maxLength": 18
          },
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 54
          },
          "response": {
            "type": "string",
            "minLength": 1,
            "maxLength": 59
          }
        },
        "required": [
          "from",
          "label"
        ]
      }
    },
  },
  required: ["claim","reasons","challenges"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const claim = requiredText(input.claim, "claim", { max: fields.claim.maxLength });
  const reasonsField = fields.reasons, reasonSchema = reasonsField.items.properties;
  const reasons = requireList(input.reasons, "reasons", { min: reasonsField.minItems, max: reasonsField.maxItems }).map((item, i) => {
    const field = "reasons[" + i + "]";
    requireKnownFields(item, field, reasonSchema);
    return {
      id: requiredExactText(item.id, field + ".id", { max: reasonSchema.id.maxLength }),
      label: requiredText(item.label, field + ".label", { max: reasonSchema.label.maxLength }),
      evidence: requiredText(item.evidence, field + ".evidence", { max: reasonSchema.evidence.maxLength }),
    };
  });
  const byId = new Set(reasons.map(({ id }) => id));
  if (byId.size !== reasons.length) throw new TypeError("Reason IDs must be distinct");
  requireDistinctText(reasons.map(({ label }) => label), "reason labels");
  const challengeField = fields.challenges, challengeSchema = challengeField.items.properties;
  const challenges = requireList(input.challenges, "challenges", { min: challengeField.minItems, max: challengeField.maxItems }).map((item, i) => {
    const field = "challenges[" + i + "]";
    requireKnownFields(item, field, challengeSchema);
    const from = requiredExactText(item.from, field + ".from", { max: challengeSchema.from.maxLength });
    const response = optionalText(item.response, field + ".response", { max: challengeSchema.response.maxLength });
    if (!byId.has(from)) throw new TypeError(field + " must name an exact supplied reason ID");
    return { from,
      label: requiredText(item.label, field + ".label", { max: challengeSchema.label.maxLength }),
      ...(response !== undefined && { response }),
    };
  });
  if (new Set(challenges.map(({ from }) => from)).size !== challenges.length) throw new TypeError("Give at most one challenge per reason");
  return { ...presentationText(input), claim, reasons, challenges };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutClaimChallengeBridge(parameters, measureText, options, localize);
  return { body: React.createElement(ClaimChallengeBridgeBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
