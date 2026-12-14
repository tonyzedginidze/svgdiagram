import { STABLE_RESPONSE_PROPERTIES, presentationText, requireObject, requireList, requiredText, requireDistinctText, DESIGN_STYLE_OPTIONS, presentationInstruction } from 'svgdiagram-ai/kit';
import { renderBody } from './framework-pillars-segmented-semicircle.jsx';
export const id = 'framework-pillars-segmented-semicircle';
export const systemInstruction = "Show 2\u20135 distinct peer pillars as equal segments of a semicircle around one shared foundation. Pillars and foundation have labels up to 28 characters and independently optional specific descriptions up to 80. Preserve pillar order. Equal segment area expresses peer concepts, not numerical proportions or rank. " + presentationInstruction("that names the subject");
export const responseSchema = {
  type: 'object',
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...{
      "pillars": {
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
      },
      "foundation": {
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
  required: ["pillars", "foundation"]
};
export const options = {
  ...Object.fromEntries(["cardShape", "cardFill", "borderWeight", "shadow", "typography", "spacing", "finish", "alignment", "colors", "palette"].map(key => [key, DESIGN_STYLE_OPTIONS[key]]))
};
export function validate(value) {
  requireObject(value, 'parameters');
  const content = {
    pillars: requireList(value.pillars, "parameters.pillars", {
      min: 2,
      max: 5,
      noun: 'entries'
    }).map((entry0, index0) => {
      requireObject(entry0, "parameters.pillars[" + index0 + "]");
      return {
        label: requiredText(entry0.label, "parameters.pillars[" + index0 + "]" + ".label", {
          max: 28
        }),
        ...(entry0.description !== undefined && {
          description: requiredText(entry0.description, "parameters.pillars[" + index0 + "]" + ".description", {
            max: 80
          })
        })
      };
    }),
    foundation: (() => {
      requireObject(value.foundation, "parameters.foundation");
      return {
        label: requiredText(value.foundation.label, "parameters.foundation.label", {
          max: 28
        }),
        ...(value.foundation.description !== undefined && {
          description: requiredText(value.foundation.description, "parameters.foundation.description", {
            max: 80
          })
        })
      };
    })()
  };
  requireDistinctText(content.pillars.map(entry => entry.label), 'pillars labels');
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
