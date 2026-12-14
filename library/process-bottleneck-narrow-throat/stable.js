import { STABLE_RESPONSE_PROPERTIES, presentationText, requireObject, requireList, requiredText, requireDistinctText, DESIGN_STYLE_OPTIONS, presentationInstruction } from 'svgdiagram-ai/kit';
import { renderBody } from './process-bottleneck-narrow-throat.jsx';
export const id = 'process-bottleneck-narrow-throat';
export const systemInstruction = "Show exactly three ordered conceptual stages: incoming work, the constraining stage, and outgoing work. Each has a distinct label up to 28 characters and independently optional specific description up to 80. The middle stage occupies the narrow throat. Widths are schematic, not supplied throughput amounts; do not infer numeric capacity. " + presentationInstruction("that names the subject");
export const responseSchema = {
  type: 'object',
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...{
      "stages": {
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
        "maxItems": 3
      }
    }
  },
  required: ["stages"]
};
export const options = {
  ...Object.fromEntries(["cardShape", "cardFill", "borderWeight", "shadow", "typography", "spacing", "finish", "alignment"].map(key => [key, DESIGN_STYLE_OPTIONS[key]]))
};
export function validate(value) {
  requireObject(value, 'parameters');
  const content = {
    stages: requireList(value.stages, "parameters.stages", {
      min: 3,
      max: 3,
      noun: 'entries'
    }).map((entry0, index0) => {
      requireObject(entry0, "parameters.stages[" + index0 + "]");
      return {
        label: requiredText(entry0.label, "parameters.stages[" + index0 + "]" + ".label", {
          max: 28
        }),
        ...(entry0.description !== undefined && {
          description: requiredText(entry0.description, "parameters.stages[" + index0 + "]" + ".description", {
            max: 80
          })
        })
      };
    })
  };
  requireDistinctText(content.stages.map(entry => entry.label), 'stages labels');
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
