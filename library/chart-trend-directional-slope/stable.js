import { STABLE_RESPONSE_PROPERTIES, presentationText, requireObject, requireList, requiredText, requiredNumber, requireDistinctText, DESIGN_STYLE_OPTIONS, presentationInstruction } from 'svgdiagram-ai/kit';
import { renderBody } from './chart-trend-directional-slope.jsx';
export const id = 'chart-trend-directional-slope';
export const systemInstruction = "Show one supplied measure over 3\u201310 equally spaced ordered observations. Entries contain distinct labels up to 24 characters and finite signed values, with exact value labels. Preserve order; straight segments connect observations without predicting future values. Optional prefix up to 3 characters and suffix up to 12 preserve supplied units; omit unknown units. All numeric values and targets must come from the request. " + presentationInstruction("that names the subject");
export const responseSchema = {
  type: 'object',
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...{
      "entries": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "label": {
              "type": "string",
              "minLength": 1,
              "maxLength": 24
            },
            "value": {
              "type": "number"
            }
          },
          "required": ["label", "value"]
        },
        "minItems": 3,
        "maxItems": 10
      },
      "prefix": {
        "type": "string",
        "minLength": 1,
        "maxLength": 3
      },
      "suffix": {
        "type": "string",
        "minLength": 1,
        "maxLength": 12
      }
    }
  },
  required: ["entries"]
};
export const options = {
  ...Object.fromEntries(["cardShape", "typography", "spacing"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: {
    type: "color",
    label: "Accent",
    optional: true
  }
};
export function validate(value) {
  requireObject(value, 'parameters');
  const content = {
    entries: requireList(value.entries, "parameters.entries", {
      min: 3,
      max: 10,
      noun: 'entries'
    }).map((entry0, index0) => {
      requireObject(entry0, "parameters.entries[" + index0 + "]");
      return {
        label: requiredText(entry0.label, "parameters.entries[" + index0 + "]" + ".label", {
          max: 24
        }),
        value: requiredNumber(entry0.value, "parameters.entries[" + index0 + "]" + ".value", {
          min: -Infinity
        })
      };
    }),
    ...(value.prefix !== undefined && {
      prefix: requiredText(value.prefix, "parameters.prefix", {
        max: 3
      })
    }),
    ...(value.suffix !== undefined && {
      suffix: requiredText(value.suffix, "parameters.suffix", {
        max: 12
      })
    })
  };
  requireDistinctText(content.entries.map(entry => entry.label), 'entries labels');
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
