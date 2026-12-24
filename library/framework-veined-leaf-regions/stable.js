import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { VeinedLeafBody, layoutVeinedLeaf } from "./framework-veined-leaf-regions.jsx";

export const id = "framework-veined-leaf-regions";

const LIMITS = Object.freeze({ parts: { min: 4, max: 5 }, title: 24, description: 80 });

export const systemInstruction = `Show ${LIMITS.parts.min} to ${LIMITS.parts.max} interdependent parts of one whole as organic lobe regions inside an angled botanical leaf partitioned by a curved central midrib and arching secondary veins, with a circular icon badge inside each region and a perimeter callout linked to each region's outer rim. Use for pillars of a growth strategy, sustainability initiatives, ecosystem capabilities, customer value drivers, or organizational health dimensions.
Give the parts in clockwise order around the leaf, starting from the upper-left lobe (labeled to the left) and continuing across the upper blade, apex, lower-right flank, and lower-left belly (labeled at the bottom). Each part has a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters stating specifically what that part contributes, and one icon id: a Tabler icon that fits (such as tabler:bolt, tabler:compass, tabler:rocket, tabler:repeat, tabler:chart-line, tabler:shield-check) or the thesvg-color logo of a named product, taking its -light variant when it has one. Lobe areas are schematic and carry no numeric weight; never invent numbers, percentages, or dates.
${presentationInstruction("that names the framework or system the parts compose")}`;

const partProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    parts: {
      type: "array",
      minItems: LIMITS.parts.min,
      maxItems: LIMITS.parts.max,
      items: {
        type: "object",
        additionalProperties: false,
        properties: partProperties,
        required: ["title", "description", "icon"],
      },
    },
  },
  required: ["parts"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validPart(part, index) {
  const path = `parts[${index}]`;
  requireObject(part, path);
  requireKnownFields(part, path, partProperties);
  return {
    title: requiredText(part.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(part.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(part.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const parts = requireList(value.parts, "parts", { ...LIMITS.parts, noun: "parts" }).map(validPart);
  requireDistinctText(parts.map((part) => part.title), "part titles");
  return { ...presentationText(value), parts };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutVeinedLeaf(parameters, measureText, options, localize);
  return { body: React.createElement(VeinedLeafBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
