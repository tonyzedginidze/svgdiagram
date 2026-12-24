import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireKnownFields, requireList, requiredExactText,
} from "svgdiagram-ai/kit";
import { RuntimeCompatibilityLayersBody, layoutRuntimeCompatibilityLayers } from "./architecture-runtime-compatibility-layers.jsx";

const VERSION_MAX = 3;
const VERSION_LENGTH = 16;
const RUNTIME_MIN = 2;
const version = { type: "string", minLength: 1, maxLength: VERSION_LENGTH };
const versions = (minItems) => ({ type: "array", minItems, maxItems: VERSION_MAX, items: version });
const references = { runtimeVersion: "runtimeVersions", clientVersion: "clientVersions", adapterVersion: "adapterVersions" };
const combinationFields = Object.fromEntries(Object.keys(references).map((key) => [key, version]));

export const id = "architecture-runtime-compatibility-layers";
export const systemInstruction = `Show a complete runtime × client × adapter compatibility allowlist as aligned version grids. A guide follows one selected client and adapter across all runtime versions. It suits finite release matrices, software migrations and vendor support tables. Supply ${RUNTIME_MIN}–${VERSION_MAX} exact runtimeVersions, and 1–${VERSION_MAX} each of clientVersions and adapterVersions, in the supplied order. Each version label is up to ${VERSION_LENGTH} characters and unique on its axis. Include every explicitly supported combination as a row with exact runtimeVersion, clientVersion and adapterVersion references. Use an empty list when the supplied allowlist confirms no combinations. Supply the exact selectedClient and selectedAdapter. Missing rows are unsupported within the stated scope. Never infer support by version ordering, naming, or neighboring records. ${presentationInstruction("that names the release combination")}`;
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    runtimeVersions: versions(RUNTIME_MIN),
    clientVersions: versions(1),
    adapterVersions: versions(1),
    supportedCombinations: {
      type: "array", minItems: 0, maxItems: VERSION_MAX ** 3,
      items: { type: "object", additionalProperties: false, properties: combinationFields, required: Object.keys(references) },
    },
    selectedClient: version,
    selectedAdapter: version,
  },
  required: ["runtimeVersions", "clientVersions", "adapterVersions", "supportedCombinations", "selectedClient", "selectedAdapter"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const readVersions = (name) => {
    const field = fields[name];
    const values = requireList(input[name], name, { min: field.minItems, max: field.maxItems, noun: "versions" })
      .map((value, i) => requiredExactText(value, `${name}[${i}]`, { max: VERSION_LENGTH }));
    if (new Set(values).size !== values.length) throw new TypeError(`${name} must contain unique exact labels`);
    return values;
  };
  const runtimeVersions = readVersions("runtimeVersions");
  const clientVersions = readVersions("clientVersions");
  const adapterVersions = readVersions("adapterVersions");
  const axes = { runtimeVersions, clientVersions, adapterVersions };
  const exact = (value, name, known) => {
    const reference = requiredExactText(value, name, { max: VERSION_LENGTH });
    if (!known.includes(reference)) throw new TypeError(`${name} must exactly name a supplied version`);
    return reference;
  };
  const supportedCombinations = requireList(input.supportedCombinations, "supportedCombinations", {
    min: fields.supportedCombinations.minItems, max: fields.supportedCombinations.maxItems, noun: "combinations",
  }).map((item, i) => {
    const name = `supportedCombinations[${i}]`;
    requireKnownFields(item, name, combinationFields);
    return Object.fromEntries(Object.entries(references).map(([key, axis]) => [key, exact(item[key], `${name}.${key}`, axes[axis])]));
  });
  const keys = supportedCombinations.map(({ runtimeVersion, clientVersion, adapterVersion }) =>
    JSON.stringify([runtimeVersion, clientVersion, adapterVersion]));
  if (new Set(keys).size !== supportedCombinations.length) throw new TypeError("Each supported combination appears only once");
  const selectedClient = exact(input.selectedClient, "selectedClient", clientVersions);
  const selectedAdapter = exact(input.selectedAdapter, "selectedAdapter", adapterVersions);
  return { ...presentationText(input), ...axes, supportedCombinations, selectedClient, selectedAdapter };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRuntimeCompatibilityLayers(parameters, measureText, options, localize);
  return { body: React.createElement(RuntimeCompatibilityLayersBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
