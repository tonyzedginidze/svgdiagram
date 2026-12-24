import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { layoutCostedBom, CostedBomBody } from "./manufacturing-costed-bom.jsx";

export const id = "manufacturing-costed-bom";
const LIMITS = { label: 22, unit: 9, quantity: 1000, price: 1000000, groups: 5, components: 10, allocations: 24 };
const groupsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": LIMITS.label},
  quantity: {"type": "integer", "minimum": 1, "maximum": LIMITS.quantity},
};
const componentsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": LIMITS.label},
  price: {"type": "number", "minimum": 0, "maximum": LIMITS.price},
};
const allocationsFields = {
  from: {"type": "string", "minLength": 1, "maxLength": LIMITS.label},
  to: {"type": "string", "minLength": 1, "maxLength": LIMITS.label},
  quantity: {"type": "integer", "minimum": 1, "maximum": LIMITS.quantity},
};
export const systemInstruction = `Show a bill of materials as nested cost arcs beside a consolidated purchase list. It suits finished products, assembly kits and machines with a single assembly tier. Supply one common currency unit up to ${LIMITS.unit} characters. Give 1–${LIMITS.groups} groups, the named assemblies, and quantity (1–${LIMITS.quantity} copies per finished unit). Give 1–${LIMITS.components} components with a name and purchase price per piece (0–${LIMITS.price} in the declared unit; zero only when explicit). Group and component labels are distinct exact names within their own lists, up to ${LIMITS.label} characters. Give 1–${LIMITS.allocations} allocations with an exact assembly name in from, an exact component name in to, and quantity (1–${LIMITS.quantity} pieces per assembly). Use every declared group and component, each pair once, in supplied order. Material cost and overall purchases are derived; exclude labor and overhead and never invent names, prices or quantities. ${presentationInstruction("that names the finished unit")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": LIMITS.unit},
    groups: { type: "array", minItems: 1, maxItems: LIMITS.groups, items: { type: "object", additionalProperties: false, properties: groupsFields, required: Object.keys(groupsFields) } },
    components: { type: "array", minItems: 1, maxItems: LIMITS.components, items: { type: "object", additionalProperties: false, properties: componentsFields, required: Object.keys(componentsFields) } },
    allocations: { type: "array", minItems: 1, maxItems: LIMITS.allocations, items: { type: "object", additionalProperties: false, properties: allocationsFields, required: Object.keys(allocationsFields) } },
  },
  required: ["unit", "groups", "components", "allocations"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const unit = requiredText(input.unit, "unit", { max: LIMITS.unit });
  const groups = requireList(input.groups, "groups", { min: 1, max: LIMITS.groups, noun: "groups" }).map((item, i) => {
    const field = `groups[${i}]`;
    requireKnownFields(item, field, groupsFields);
    return {
      label: requiredExactText(item.label, field + ".label", { max: LIMITS.label }),
      quantity: requiredNumber(item.quantity, field + ".quantity", { min: 1, max: LIMITS.quantity, integer: true }),
    };
  });
  const components = requireList(input.components, "components", { min: 1, max: LIMITS.components, noun: "components" }).map((item, i) => {
    const field = `components[${i}]`;
    requireKnownFields(item, field, componentsFields);
    return {
      label: requiredExactText(item.label, field + ".label", { max: LIMITS.label }),
      price: requiredNumber(item.price, field + ".price", { min: 0, max: LIMITS.price }),
    };
  });
  const allocations = requireList(input.allocations, "allocations", { min: 1, max: LIMITS.allocations, noun: "allocations" }).map((item, i) => {
    const field = `allocations[${i}]`;
    requireKnownFields(item, field, allocationsFields);
    return {
      from: requiredExactText(item.from, field + ".from", { max: LIMITS.label }),
      to: requiredExactText(item.to, field + ".to", { max: LIMITS.label }),
      quantity: requiredNumber(item.quantity, field + ".quantity", { min: 1, max: LIMITS.quantity, integer: true }),
    };
  });

  const groupLabels = new Set(groups.map(({ label }) => label));
  const componentLabels = new Set(components.map(({ label }) => label));
  if (groupLabels.size !== groups.length) throw new TypeError("Assembly labels must be unique exact names");
  if (componentLabels.size !== components.length) throw new TypeError("Component labels must be unique exact names");
  const pairs = new Set(), usedGroups = new Set(), usedComponents = new Set();
  for (const { from, to } of allocations) {
    const key = JSON.stringify([from, to]);
    if (!groupLabels.has(from) || !componentLabels.has(to)) throw new TypeError("An allocation must reference existing exact assembly and component names");
    if (pairs.has(key)) throw new TypeError(`The allocation from ${from} to ${to} appears more than once`);
    pairs.add(key);
    usedGroups.add(from);
    usedComponents.add(to);
  }
  if (usedGroups.size !== groups.length || usedComponents.size !== components.length) {
    throw new TypeError("Every supplied assembly and purchased component must have an allocation");
  }
  return { ...presentationText(input), unit, groups, components, allocations };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCostedBom(parameters, measureText, options, localize);
  return { body: React.createElement(CostedBomBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
