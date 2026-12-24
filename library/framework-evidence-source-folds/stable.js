import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { EvidenceSourceFoldsBody, layoutEvidenceSourceFolds } from "./framework-evidence-source-folds.jsx";

export const id = "framework-evidence-source-folds";
export const systemInstruction = `Trace documented reuse of original artifacts through reports, summaries and audits. Give 4 to 13 evidenceRecords, each with a distinct id (1–18 characters) and label (1–27 characters). A record that reuses another has parent as that exact upstream id. Omit parent for the 2 or 3 supplied original artifacts, each of which has downstream reuse. Each chain has at most one intermediate reuse between root and final report. Preserve repeated reporting as separate records. Never infer links, merge equivalent-looking labels or claim statistical or editorial independence. ${presentationInstruction("that names the evidence being traced")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    evidenceRecords: {
      "type": "array",
      "minItems": 4,
      "maxItems": 13,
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
            "maxLength": 27
          },
          "parent": {
            "type": "string",
            "minLength": 1,
            "maxLength": 18
          }
        },
        "required": [
          "id",
          "label"
        ]
      }
    },
  },
  required: ["evidenceRecords"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const schema = fields.evidenceRecords.items.properties;
  const evidenceRecords = requireList(input.evidenceRecords, "evidenceRecords", { min: fields.evidenceRecords.minItems, max: fields.evidenceRecords.maxItems }).map((item, i) => {
    const field = "evidenceRecords[" + i + "]";
    requireKnownFields(item, field, schema);
    const id = requiredExactText(item.id, field + ".id", { max: schema.id.maxLength });
    const label = requiredText(item.label, field + ".label", { max: schema.label.maxLength });
    const parent = item.parent === undefined ? undefined : requiredExactText(item.parent, field + ".parent", { max: schema.parent.maxLength });
    return { id, label, ...(parent !== undefined ? { parent } : {}) };
  });
  const byId = new Map(evidenceRecords.map((item) => [item.id, item]));
  if (byId.size !== evidenceRecords.length) throw new TypeError("Evidence record IDs must be distinct");
  const roots = evidenceRecords.filter(({ parent }) => parent === undefined);
  if (roots.length < 2 || roots.length > 3) throw new TypeError("Give two or three original artifacts");
  if (roots.some(({ id }) => !evidenceRecords.some(({ parent }) => parent === id))) throw new TypeError("Every original artifact needs downstream reuse");
  for (const item of evidenceRecords) {
    const visited = new Set([item.id]);
    let parent = item.parent;
    while (parent !== undefined) {
      if (!byId.has(parent)) throw new TypeError("Every parent must be an exact supplied evidence ID");
      if (visited.has(parent)) throw new TypeError("Evidence provenance cannot contain a citation cycle");
      visited.add(parent);
      if (visited.size > 3) throw new TypeError("A report can have at most one intermediate reuse");
      parent = byId.get(parent).parent;
    }
  }
  return { ...presentationText(input), evidenceRecords };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutEvidenceSourceFolds(parameters, measureText, options, localize);
  return { body: React.createElement(EvidenceSourceFoldsBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
