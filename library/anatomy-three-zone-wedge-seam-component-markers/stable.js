import React from "react";
import { DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText } from "svgdiagram-ai/kit";
import { ZonedAnatomyBody, layoutZonedAnatomy } from "./anatomy-three-zone-wedge-seam-component-markers.jsx";

export const id = "anatomy-three-zone-wedge-seam-component-markers";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const subjectProperties = { title: text(42), description: text(56) };
const nodeProperties = { name: text(20), title: text(28), description: text(56), icon: text(64), points: { type: "array", minItems: 1, maxItems: 2, items: text(30) } };
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    subjectLabel: text(28),
    subject: { type: "object", additionalProperties: false, properties: subjectProperties, required: ["title", "description"] },
    nodes: { type: "array", minItems: 3, maxItems: 3, items: { type: "object", additionalProperties: false, properties: nodeProperties, required: ["name", "title", "description", "icon"] } },
  }, required: ["subjectLabel", "subject", "nodes"],
};
export const systemInstruction = `Show what one subject is made of as three named zones: a primary part, the part that carries it out, and a part that spans both. Use it for a service offer (scope, delivery, assurance), a product (core function, how it ships, support), a course (content, format, learner support), an event (program, logistics, hosting) or a team charter (mission, ways of working, backing). Give subjectLabel up to 28 characters naming what kind of subject it is, subject.title up to 42 naming the subject and subject.description up to 56 explaining its purpose. Give exactly three nodes in this order: first the primary part, drawn emphasized in the upper-left zone; second the part that carries out or delivers the first, in the lower-left zone; third the part that spans and backs both, in the right zone. Each node has a distinct name up to 20 naming its zone role, title up to 28 naming its role-specific content, description up to 56 explaining it, a fitting icon, and independently optional points of one to two phrases up to 30 naming its supplied components. Omitted points mean no component details supplied; do not invent components to fill a zone. Each component stays in its owning zone with its own attached marker. Adjacent zones show membership within one subject, not chronology, inherited pricing, relative value or measured quality. Planned arrangements remain plans, not verified performance, guarantees or completed compliance. Preserve supplied facts and specific informative wording; never invent dates, metrics, approval, commitments or results. Identify fictional and proposed subjects visibly in subtext. Icons are fitting Tabler identifiers such as tabler:focus-2, tabler:tool or tabler:clipboard-check, and thesvg-color logos for named companies or products. ${presentationInstruction("that names the subject and its parts")}`;
export const options = { ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !["alignment", "colors", "palette"].includes(name))), accent: { type: "color", label: "Accent", optional: true } };
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const subjectLabel = requiredText(value.subjectLabel, "subjectLabel", { max: 28 });
  requireKnownFields(value.subject, "subject", subjectProperties);
  const subject = { title: requiredText(value.subject.title, "subject.title", { max: 42 }), description: requiredText(value.subject.description, "subject.description", { max: 56 }) };
  requireList(value.nodes, "nodes", { min: 3, max: 3, noun: "zones" });
  const nodes = value.nodes.map((node, index) => {
    const field = `nodes[${index}]`;
    requireKnownFields(node, field, nodeProperties);
    let points;
    if (Object.hasOwn(node, "points")) {
      requireList(node.points, `${field}.points`, { min: 1, max: 2, noun: "supplied components" });
      points = node.points.map((point, at) => requiredText(point, `${field}.points[${at}]`, { max: 30 }));
    }
    return { name: requiredText(node.name, `${field}.name`, { max: 20 }), title: requiredText(node.title, `${field}.title`, { max: 28 }), description: requiredText(node.description, `${field}.description`, { max: 56 }), icon: requiredIcon(node.icon, `${field}.icon`), ...(points !== undefined && { points }) };
  });
  requireDistinctText(nodes.map(node => node.name), "zone names");
  return { ...presentationText(value), subjectLabel, subject, nodes };
}
export function render({ title, subtext, ...parameters }, { measureText, options }) {
  const layout = layoutZonedAnatomy(parameters, measureText, options);
  return { body: React.createElement(ZonedAnatomyBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, responseSchema, systemInstruction, options, validate, render };
