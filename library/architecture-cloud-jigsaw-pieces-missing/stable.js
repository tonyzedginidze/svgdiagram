import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { CloudJigsawBody, layoutCloudJigsaw } from "./architecture-cloud-jigsaw-pieces-missing.jsx";

export const id = "architecture-cloud-jigsaw-pieces-missing";

const LIMITS = Object.freeze({ components: { min: 3, max: 6 }, missing: 2, title: 24, description: 72, heading: 20 });

export const systemInstruction = `Show ${LIMITS.components.min} to ${LIMITS.components.max} components of one cloud platform, service or product suite as the solid interlocking jigsaw pieces of a cloud: a component that is in place sits locked into the cloud, and a missing one floats lifted out beside its empty, dashed socket, so the gap in the whole is seen at once. Each piece leads to its icon, name and description, under a key of the two states. Use for cloud migration scope, the capabilities of a platform, the services of a product suite, or what a hosted offering still lacks.
Give placedLabel and missingLabel, each 1 to ${LIMITS.heading} characters, naming the two states in the request's terms, such as In place and Missing or Live and Planned. Give components in the request's order (the upper row of pieces first, left to right, then the lower row), each with a distinct title of 1 to ${LIMITS.title} characters naming the component, a description of 1 to ${LIMITS.description} characters saying specifically what it provides, an icon, and placed: true when the request says the component exists, is live or done, and false when it is missing, planned or not yet done. At least one component is in place and at most ${LIMITS.missing} are missing. Never guess a state the request does not give; neighbouring pieces imply no relationship and piece sizes carry no amount. Never invent numbers.
${NODE_ICON_INSTRUCTION}
${presentationInstruction("that names the platform and what it still lacks")}`;

const componentProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
  placed: { type: "boolean" },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    placedLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    missingLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    components: {
      type: "array", minItems: LIMITS.components.min, maxItems: LIMITS.components.max,
      items: { type: "object", additionalProperties: false, properties: componentProperties, required: ["title", "description", "icon", "placed"] },
    },
  },
  required: ["placedLabel", "missingLabel", "components"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validComponent(component, index) {
  const path = `components[${index}]`;
  requireKnownFields(component, path, componentProperties);
  if (typeof component.placed !== "boolean") throw new TypeError(`${path}.placed must be true or false`);
  return {
    title: requiredText(component.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(component.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(component.icon, `${path}.icon`),
    placed: component.placed,
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const components = requireList(value.components, "components", { ...LIMITS.components, noun: "components" }).map(validComponent);
  requireDistinctText(components.map((component) => component.title), "component titles");
  const missing = components.filter((component) => !component.placed).length;
  if (missing === components.length) throw new TypeError("At least one component must be in place, so the cloud has a piece to stand");
  if (missing > LIMITS.missing) throw new TypeError(`At most ${LIMITS.missing} components may be missing, so each lifted piece stands clear beside its socket; ${missing} are`);
  const placedLabel = requiredText(value.placedLabel, "placedLabel", { max: LIMITS.heading });
  const missingLabel = requiredText(value.missingLabel, "missingLabel", { max: LIMITS.heading });
  requireDistinctText([placedLabel, missingLabel], "placedLabel and missingLabel");
  return { ...presentationText(value), placedLabel, missingLabel, components };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCloudJigsaw(parameters, measureText, options, localize);
  return { body: React.createElement(CloudJigsawBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
