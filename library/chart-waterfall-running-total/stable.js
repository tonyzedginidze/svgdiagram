import { STABLE_RESPONSE_PROPERTIES, presentationText, requireObject, requireList, requiredText, requiredNumber, requireDistinctText, sumAmounts, DESIGN_STYLE_OPTIONS, presentationInstruction } from 'svgdiagram-ai/kit';
import { renderBody } from './chart-waterfall-running-total.jsx';
export const id = 'chart-waterfall-running-total';
export const systemInstruction = "Show how one supplied finite signed opening value and 1\u20138 ordered changes produce a closing total. Changes have distinct labels up to 24 characters and finite signed values. The renderer computes the running totals; never invent balancing changes. Give distinct beforeLabel and afterLabel up to 16 characters naming the opening and closing totals in the request's own terms and language, such as Opening and Closing or 2025 revenue and 2026 revenue. Optional prefix up to 3 characters and suffix up to 12 preserve supplied units; omit unknown units. All numeric values and targets must come from the request. " + presentationInstruction("that names the subject");
export const responseSchema = {
  type: 'object',
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...{
      "value": {
        "type": "number"
      },
      "changes": {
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
        "minItems": 1,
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
  required: ["value", "changes", "beforeLabel", "afterLabel"]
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
    value: requiredNumber(value.value, "parameters.value", {
      min: -Infinity
    }),
    changes: requireList(value.changes, "parameters.changes", {
      min: 1,
      max: 8,
      noun: 'entries'
    }).map((entry0, index0) => {
      requireObject(entry0, "parameters.changes[" + index0 + "]");
      return {
        label: requiredText(entry0.label, "parameters.changes[" + index0 + "]" + ".label", {
          max: 24
        }),
        value: requiredNumber(entry0.value, "parameters.changes[" + index0 + "]" + ".value", {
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
  requireDistinctText(content.changes.map(entry => entry.label), 'changes labels');
  requireDistinctText([content.beforeLabel, content.afterLabel], 'state labels');
  for (let i = 0; i < content.changes.length; i++) requiredNumber(sumAmounts([content.value, ...content.changes.slice(0, i + 1).map(entry => entry.value)]), `running balance after changes[${i}]`);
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
