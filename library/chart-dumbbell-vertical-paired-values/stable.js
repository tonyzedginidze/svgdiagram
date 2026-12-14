import { STABLE_RESPONSE_PROPERTIES, presentationText, requireObject, requireList, requiredText, requiredNumber, requireDistinctText, DESIGN_STYLE_OPTIONS, presentationInstruction } from 'svgdiagram-ai/kit';
import { renderBody } from './chart-dumbbell-vertical-paired-values.jsx';
export const id = 'chart-dumbbell-vertical-paired-values';
export const systemInstruction = "Compare 2\u20138 paired signed finite before and after amounts as linked vertical points on one common axis. Changes contain distinct aspect labels up to 28 characters and before/after amounts. Required distinct beforeLabel and afterLabel up to 16 characters identify the two states. Preserve equality and direction without inferring improvement. Optional prefix up to 3 characters and suffix up to 12 preserve supplied units; omit unknown units. All numeric values and targets must come from the request. " + presentationInstruction("that names the subject");
export const responseSchema = {
  type: 'object',
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...{
      "changes": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "aspect": {
              "type": "string",
              "minLength": 1,
              "maxLength": 28
            },
            "before": {
              "type": "number"
            },
            "after": {
              "type": "number"
            }
          },
          "required": ["aspect", "before", "after"]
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
  required: ["changes", "beforeLabel", "afterLabel"]
};
export const options = {
  ...Object.fromEntries(["cardShape", "typography", "spacing", "palette"].map(key => [key, DESIGN_STYLE_OPTIONS[key]]))
};
export function validate(value) {
  requireObject(value, 'parameters');
  const content = {
    changes: requireList(value.changes, "parameters.changes", {
      min: 2,
      max: 8,
      noun: 'entries'
    }).map((entry0, index0) => {
      requireObject(entry0, "parameters.changes[" + index0 + "]");
      return {
        aspect: requiredText(entry0.aspect, "parameters.changes[" + index0 + "]" + ".aspect", {
          max: 28
        }),
        before: requiredNumber(entry0.before, "parameters.changes[" + index0 + "]" + ".before", {
          min: -Infinity
        }),
        after: requiredNumber(entry0.after, "parameters.changes[" + index0 + "]" + ".after", {
          min: -Infinity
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
  requireDistinctText(content.changes.map(entry => entry.aspect), 'changes labels');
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
