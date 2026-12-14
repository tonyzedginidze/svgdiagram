import { STABLE_RESPONSE_PROPERTIES, presentationText, requireObject, requireList, requiredText, requireDistinctText, DESIGN_STYLE_OPTIONS, presentationInstruction } from 'svgdiagram-ai/kit';
import { renderBody } from './layers-iceberg-visible-hidden.jsx';
export const id = 'layers-iceberg-visible-hidden';
export const systemInstruction = "Show 3\u20136 ordered layers of an iceberg: the first visible layer above a waterline and the remaining hidden layers below it. Each distinct label is up to 28 characters with independently optional specific description up to 80. Preserve the supplied order and whether hidden layers are proposed or established. Areas are schematic, not numeric quantities. " + presentationInstruction("that names the subject");
export const responseSchema = {
  type: 'object',
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...{
      "layers": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "label": {
              "type": "string",
              "minLength": 1,
              "maxLength": 28
            },
            "description": {
              "type": "string",
              "minLength": 1,
              "maxLength": 80
            }
          },
          "required": ["label"]
        },
        "minItems": 3,
        "maxItems": 6
      }
    }
  },
  required: ["layers"]
};
export const options = {
  ...Object.fromEntries(["cardShape", "cardFill", "borderWeight", "shadow", "typography", "spacing", "finish", "alignment", "colors", "palette"].map(key => [key, DESIGN_STYLE_OPTIONS[key]]))
};
export function validate(value) {
  requireObject(value, 'parameters');
  const content = {
    layers: requireList(value.layers, "parameters.layers", {
      min: 3,
      max: 6,
      noun: 'entries'
    }).map((entry0, index0) => {
      requireObject(entry0, "parameters.layers[" + index0 + "]");
      return {
        label: requiredText(entry0.label, "parameters.layers[" + index0 + "]" + ".label", {
          max: 28
        }),
        ...(entry0.description !== undefined && {
          description: requiredText(entry0.description, "parameters.layers[" + index0 + "]" + ".description", {
            max: 80
          })
        })
      };
    })
  };
  requireDistinctText(content.layers.map(entry => entry.label), 'layers labels');
  return {
    ...presentationText(value),
    ...content
  };
}
export function render(parameters, context) {
  return {
    ...renderBody(parameters, context),
    text: presentationText(parameters)
  };
}
export default {
  id,
  systemInstruction,
  responseSchema,
  options,
  validate,
  render
};
