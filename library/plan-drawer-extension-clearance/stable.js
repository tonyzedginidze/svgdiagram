import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { DrawerExtensionClearanceBody, layoutDrawerExtensionClearance } from "./plan-drawer-extension-clearance.jsx";

export const id = "plan-drawer-extension-clearance";
export const systemInstruction = `Compare the stowed and extended positions of a sliding drawer, equipment tray, or pull-out rack against a fixed clearance plane. Give one common unit up to 10 characters. Give cabinetDepth, drawerDepth, drawerWidth, drawerHeight, and drawerTravel as whole measurements from 1 to 900 in that unit. Give aisleClearance, the distance from the closed front to the plane, as a whole measurement from 0 to 900. Use only the supplied dimensions. The drawer starts flush and slides straight without changing its footprint. Its depth cannot exceed the cabinet depth. The drawing shows geometric clearance without inferring safe tolerances, ratings, or operation. ${presentationInstruction("that names the sliding mechanism and the clearance being checked")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 10},
    cabinetDepth: {"type": "integer", "minimum": 1, "maximum": 900},
    drawerDepth: {"type": "integer", "minimum": 1, "maximum": 900},
    drawerWidth: {"type": "integer", "minimum": 1, "maximum": 900},
    drawerHeight: {"type": "integer", "minimum": 1, "maximum": 900},
    drawerTravel: {"type": "integer", "minimum": 1, "maximum": 900},
    aisleClearance: {"type": "integer", "minimum": 0, "maximum": 900},
  },
  required: ["unit","cabinetDepth","drawerDepth","drawerWidth","drawerHeight","drawerTravel","aisleClearance"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const unit = requiredText(input.unit, "unit", {max: fields.unit.maxLength});
  const names = ["cabinetDepth", "drawerDepth", "drawerWidth", "drawerHeight", "drawerTravel", "aisleClearance"];
  const dimensions = Object.fromEntries(names.map((name) => {
    const rule = fields[name];
    return [name, requiredNumber(input[name], name, {min: rule.minimum, max: rule.maximum, integer: true})];
  }));
  if (dimensions.drawerDepth > dimensions.cabinetDepth) throw new TypeError("The closed drawer must fit inside the cabinet depth");
  return {...presentationText(input), unit, ...dimensions};
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDrawerExtensionClearance(parameters, measureText, options, localize);
  return { body: React.createElement(DrawerExtensionClearanceBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
