import { STABLE_RESPONSE_PROPERTIES, presentationText, requireObject, requireList, requiredText, requiredNumber, requireDistinctText, DESIGN_STYLE_OPTIONS, presentationInstruction } from 'svgdiagram-ai/kit';
import { renderBody } from './chart-performance-target-actual.jsx';
export const id = 'chart-performance-target-actual';
export const systemInstruction = "Compare 2\u20138 supplied actual amounts with corresponding targets on one common zero scale. Metrics have distinct labels up to 28 characters and finite nonnegative value and target. Give distinct beforeLabel and afterLabel up to 16 characters naming the actual and target series in the request's own terms and language, such as Actual and Target. Do not infer favorable outcomes from an increase. Optional prefix up to 3 characters and suffix up to 12 preserve supplied units; omit unknown units. All numeric values and targets must come from the request. " + presentationInstruction("that names the subject");
export const responseSchema = {
  type: 'object',
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...{
      "metrics": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "label": {
              "type": "string",
              "minLength": 1,
              "maxLength": 28
            },
            "value": {
              "type": "number",
              "minimum": 0
            },
            "target": {
              "type": "number",
              "minimum": 0
            }
          },
          "required": ["label", "value", "target"]
        },
        "minItems": 2,
        "maxItems": 8
      },
      "beforeLabel": {
        "type": "string",
        "minLength": 1,
        "maxLength": 16
      },
      "afterLabel": {
        "type": "string",
        "minLength": 1,
        "maxLength": 16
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
  required: ["metrics", "beforeLabel", "afterLabel"]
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
    metrics: requireList(value.metrics, "parameters.metrics", {
      min: 2,
      max: 8,
      noun: 'entries'
    }).map((entry0, index0) => {
      requireObject(entry0, "parameters.metrics[" + index0 + "]");
      return {
        label: requiredText(entry0.label, "parameters.metrics[" + index0 + "]" + ".label", {
          max: 28
        }),
        value: requiredNumber(entry0.value, "parameters.metrics[" + index0 + "]" + ".value", {
          min: 0
        }),
        target: requiredNumber(entry0.target, "parameters.metrics[" + index0 + "]" + ".target", {
          min: 0
        })
      };
    }),
    beforeLabel: requiredText(value.beforeLabel, "parameters.beforeLabel", {
      max: 16
    }),
    afterLabel: requiredText(value.afterLabel, "parameters.afterLabel", {
      max: 16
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
  requireDistinctText(content.metrics.map(entry => entry.label), 'metrics labels');
  requireDistinctText([content.beforeLabel, content.afterLabel], 'state labels');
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
