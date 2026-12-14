import React from "react";
import { DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireList, requireObject, requiredIcon, requiredText } from "svgdiagram-ai/kit";
import { ServiceCardsBody, layoutServiceCards } from "./cards-service-header-icon-checklist.jsx";
export const id = "cards-service-header-icon-checklist";
export const systemInstruction = `Show two to four supplied parallel services, offerings, practice areas or modules as cards with icon headers and checklists of stated inclusions. Keep their supplied order and the points belonging to each offering. Each service has a name up to 32 characters, one icon, an independently optional description up to 80 characters, and two to four included points up to 56 characters each. Use only supplied inclusions and descriptions; never invent capabilities, benefits, prices, dates, quantities or recommendations. A check means an explicitly included item, not completed work or endorsement. Missing descriptions remain absent. Use a Tabler icon fitting the service, or the thesvg-color logo for a named product, company or technology, using its -light variant where available. ${presentationInstruction("that names the supplied offerings")}`;
export const responseSchema = { type: "object", properties: { ...STABLE_RESPONSE_PROPERTIES,
  services: { type: "array", minItems: 2, maxItems: 4, items: { type: "object", properties: {
    name: { type: "string", minLength: 1, maxLength: 32 }, icon: { type: "string", minLength: 1, maxLength: 64 },
    description: { type: "string", minLength: 1, maxLength: 80 },
    points: { type: "array", minItems: 2, maxItems: 4, items: { type: "string", minLength: 1, maxLength: 56 } },
  }, required: ["name", "icon", "points"] } },
}, required: ["services"] };
export const options = { ...DESIGN_STYLE_OPTIONS, ...LINE_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };
function validService(service, index) {
  const field = `services[${index}]`;
  requireObject(service, field);
  requireList(service.points, `${field}.points`, { min: 2, max: 4, noun: "points" });
  const description = optionalText(service.description, `${field}.description`, { max: 80 });
  return { name: requiredText(service.name, `${field}.name`, { max: 32 }), icon: requiredIcon(service.icon, `${field}.icon`), ...(description !== undefined && { description }), points: service.points.map((point, i) => requiredText(point, `${field}.points[${i}]`, { max: 56 })) };
}
export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.services, "services", { min: 2, max: 4, noun: "services" });
  return { ...presentationText(value), services: value.services.map(validService) };
}
export function render({ title, subtext, services }, { measureText, options }) {
  const layout = layoutServiceCards(services, measureText, options);
  return { body: React.createElement(ServiceCardsBody, { services, layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
