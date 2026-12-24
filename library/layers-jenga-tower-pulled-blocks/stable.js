import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { JengaTowerBody, layoutJengaTower } from "./layers-jenga-tower-pulled-blocks.jsx";

export const id = "layers-jenga-tower-pulled-blocks";

const LIMITS = Object.freeze({ minLayers: 3, maxLayers: 6, blocks: 3, maxRemoved: 8, layerLabel: 24, blockLabel: 22, keyLabel: 24 });
const KINDS = Object.freeze(["kept", "removed", "atRisk"]);

export const systemInstruction = `Show a Jenga tower: a wooden block tower of ${LIMITS.minLayers} to ${LIMITS.maxLayers} layers, each built from exactly ${LIMITS.blocks} named blocks and turned across the layer below. Blocks pulled out of a layer leave a gap and lie on the floor in front of the tower; blocks at risk slide halfway out. Use to show how removing supports weakens a layered system: cost cuts across functions, controls dropped from a security stack, roles cut from teams, checks skipped in a release process.
Give layers from the bottom up, each with label (1 to ${LIMITS.layerLabel} characters). Give blocks, exactly ${LIMITS.blocks} for each layer, each with label (1 to ${LIMITS.blockLabel} characters), layer (its layer's label exactly) and kind: "kept" for a block still in place, "removed" for one already pulled out, "atRisk" for one being considered for removal. A layer's blocks run across it in the order listed (side, middle, side). Every layer below the top must keep its middle block or both side blocks (a block at risk still counts as in place), as a real tower needs to stand; the top layer keeps at least one block. At most ${LIMITS.maxRemoved} blocks are removed in total. Give removedLabel, the caption for the pulled blocks (1 to ${LIMITS.keyLabel} characters, such as Cut this year), and atRiskLabel, the caption for the blocks at risk (1 to ${LIMITS.keyLabel} characters, such as Under review). Use only supplied blocks and statuses.
${presentationInstruction("that names the system and what is being pulled from it")}`;

const textSchema = (max, description) => ({ type: "string", minLength: 1, maxLength: max, description });

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    layers: {
      type: "array",
      minItems: LIMITS.minLayers,
      maxItems: LIMITS.maxLayers,
      description: "Tower layers from the bottom up.",
      items: { type: "object", additionalProperties: false, properties: { label: textSchema(LIMITS.layerLabel, "Layer name.") }, required: ["label"] },
    },
    blocks: {
      type: "array",
      minItems: LIMITS.minLayers * LIMITS.blocks,
      maxItems: LIMITS.maxLayers * LIMITS.blocks,
      description: `Exactly ${LIMITS.blocks} blocks per layer; a layer's blocks run across it in the order listed: side, middle, side.`,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          label: textSchema(LIMITS.blockLabel, "Block name."),
          layer: textSchema(LIMITS.layerLabel, "The label of the layer the block sits in."),
          kind: { type: "string", enum: KINDS, description: "kept, removed (already pulled out) or atRisk (being considered for removal)." },
        },
        required: ["label", "layer", "kind"],
      },
    },
    removedLabel: textSchema(LIMITS.keyLabel, "Caption for the pulled blocks."),
    atRiskLabel: textSchema(LIMITS.keyLabel, "Caption for the blocks at risk."),
  },
  required: ["layers", "blocks", "removedLabel", "atRiskLabel"],
};

export const options = {
  accent: { type: "color", label: "Blocks at risk", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

const standing = (block) => block.kind !== "removed";

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const layerLabels = requireList(value.layers, "layers", { min: LIMITS.minLayers, max: LIMITS.maxLayers, noun: "layers" }).map((layer, index) => {
    const field = `layers[${index}]`;
    requireKnownFields(requireObject(layer, field), field, responseSchema.properties.layers.items.properties);
    return requiredText(layer.label, `${field}.label`, { max: LIMITS.layerLabel });
  });
  requireDistinctText(layerLabels, "layers labels");
  const blocks = requireList(value.blocks, "blocks", { min: layerLabels.length * LIMITS.blocks, max: layerLabels.length * LIMITS.blocks, noun: "blocks" }).map((block, index) => {
    const field = `blocks[${index}]`;
    requireKnownFields(requireObject(block, field), field, responseSchema.properties.blocks.items.properties);
    return {
      label: requiredText(block.label, `${field}.label`, { max: LIMITS.blockLabel }),
      layer: requireChoice(block.layer, `${field}.layer`, layerLabels),
      kind: requireChoice(block.kind, `${field}.kind`, KINDS),
    };
  });
  const layers = layerLabels.map((label) => {
    const own = blocks.filter((block) => block.layer === label);
    if (own.length !== LIMITS.blocks) throw new TypeError(`layer "${label}" has ${own.length} blocks; give exactly ${LIMITS.blocks}`);
    return { label, blocks: own };
  });
  requireDistinctText(layers.flatMap((layer) => layer.blocks.map((block) => block.label)), "block labels");
  layers.forEach((layer, index) => {
    const [first, middle, last] = layer.blocks;
    if (index < layers.length - 1 && !standing(middle) && !(standing(first) && standing(last))) {
      throw new TypeError(`layers[${index}] "${layer.label}" cannot carry the layers above it: keep its middle block or both side blocks`);
    }
    if (!layer.blocks.some(standing)) throw new TypeError(`layers[${index}] "${layer.label}" has every block removed; keep at least one`);
  });
  const removed = layers.flatMap((layer) => layer.blocks).filter((block) => block.kind === "removed").length;
  if (removed > LIMITS.maxRemoved) throw new TypeError(`${removed} blocks are removed; at most ${LIMITS.maxRemoved} fit on the floor`);
  return {
    ...presentationText(value),
    layers: layerLabels.map((label) => ({ label })),
    blocks,
    removedLabel: requiredText(value.removedLabel, "removedLabel", { max: LIMITS.keyLabel }),
    atRiskLabel: requiredText(value.atRiskLabel, "atRiskLabel", { max: LIMITS.keyLabel }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layers = parameters.layers.map(({ label }) => ({ label, blocks: parameters.blocks.filter((block) => block.layer === label) }));
  const layout = layoutJengaTower({ ...parameters, layers }, measureText, options, localize);
  return { body: React.createElement(JengaTowerBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
