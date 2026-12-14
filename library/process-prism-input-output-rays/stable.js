import { STABLE_RESPONSE_PROPERTIES, presentationText, requireObject, requireList, requiredText, requireDistinctText, DESIGN_STYLE_OPTIONS, presentationInstruction } from 'svgdiagram-ai/kit';
import { renderBody } from './process-prism-input-output-rays.jsx';
export const id = 'process-prism-input-output-rays';
export const systemInstruction = "Decompose one supplied input into 2\u20135 distinct output perspectives through a triangular prism. Inputs contains exactly one label up to 28 characters. Outputs have distinct labels up to 28 and independently optional specific descriptions up to 80. Rays express conceptual decomposition, not optical measurements or quantitative shares. " + presentationInstruction("that names the subject");
export const responseSchema = {
  type: 'object',
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...{
      "inputs": {
        "type": "array",
        "items": {
          "type": "string",
          "minLength": 1,
          "maxLength": 28
        },
        "minItems": 1,
        "maxItems": 1
      },
      "outputs": {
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
        "minItems": 2,
        "maxItems": 5
      }
    }
  },
  required: ["inputs", "outputs"]
};
export const options = {
  ...Object.fromEntries(["cardShape", "cardFill", "borderWeight", "shadow", "typography", "spacing", "finish", "colors", "palette"].map(key => [key, DESIGN_STYLE_OPTIONS[key]]))
};
export function validate(value) {
  requireObject(value, 'parameters');
  const content = {
    inputs: requireList(value.inputs, "parameters.inputs", {
      min: 1,
      max: 1,
      noun: 'entries'
    }).map((entry0, index0) => requiredText(entry0, "parameters.inputs[" + index0 + "]", {
      max: 28
    })),
    outputs: requireList(value.outputs, "parameters.outputs", {
      min: 2,
      max: 5,
      noun: 'entries'
    }).map((entry1, index1) => {
      requireObject(entry1, "parameters.outputs[" + index1 + "]");
      return {
        label: requiredText(entry1.label, "parameters.outputs[" + index1 + "]" + ".label", {
          max: 28
        }),
        ...(entry1.description !== undefined && {
          description: requiredText(entry1.description, "parameters.outputs[" + index1 + "]" + ".description", {
            max: 80
          })
        })
      };
    })
  };
  requireDistinctText(content.outputs.map(entry => entry.label), 'outputs labels');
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
