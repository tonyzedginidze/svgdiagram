import { STABLE_RESPONSE_PROPERTIES, presentationText, requireObject, requiredText, DESIGN_STYLE_OPTIONS, presentationInstruction } from 'svgdiagram-ai/kit';
import { renderBody } from './comparison-balance-equal-tradeoffs.jsx';
export const id = 'comparison-balance-equal-tradeoffs';
export const systemInstruction = "Show exactly two competing considerations on a level balance scale. Left and right each have a distinct label up to 28 characters and an independently optional specific description up to 80. The balance is an illustrative trade-off; it does not imply measured equality, weights, or an objectively preferred side. " + presentationInstruction("that names the subject");
export const responseSchema = {
  type: 'object',
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...{
      "left": {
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
      "right": {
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
      }
    }
  },
  required: ["left", "right"]
};
export const options = {
  ...Object.fromEntries(["cardShape", "cardFill", "borderWeight", "shadow", "typography", "spacing", "finish", "alignment", "colors", "palette"].map(key => [key, DESIGN_STYLE_OPTIONS[key]]))
};
export function validate(value) {
  requireObject(value, 'parameters');
  const content = {
    left: (() => {
      requireObject(value.left, "parameters.left");
      return {
        label: requiredText(value.left.label, "parameters.left.label", {
          max: 28
        }),
        ...(value.left.description !== undefined && {
          description: requiredText(value.left.description, "parameters.left.description", {
            max: 80
          })
        })
      };
    })(),
    right: (() => {
      requireObject(value.right, "parameters.right");
      return {
        label: requiredText(value.right.label, "parameters.right.label", {
          max: 28
        }),
        ...(value.right.description !== undefined && {
          description: requiredText(value.right.description, "parameters.right.description", {
            max: 80
          })
        })
      };
    })()
  };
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
