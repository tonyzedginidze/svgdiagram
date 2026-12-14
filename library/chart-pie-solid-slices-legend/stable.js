import { STABLE_RESPONSE_PROPERTIES, presentationText, requireObject, requireList, requiredText, requiredNumber, requireDistinctText, sumAmounts, requirePercentageTotal, DESIGN_STYLE_OPTIONS, presentationInstruction } from 'svgdiagram-ai/kit';
import { renderBody } from './chart-pie-solid-slices-legend.jsx';
export const id = 'chart-pie-solid-slices-legend';
export const systemInstruction = "Show 2\u20136 positive supplied finite amounts as solid pie slices with a keyed side legend. Segments contain distinct labels up to 28 characters and value. All amounts must share one unit and partition one total. The renderer derives rounded shares and preserves exact amounts. If suffix is %, values must total100 and prefix must be absent. Do not invent shares. Optional prefix up to 3 characters and suffix up to 12 preserve supplied units; omit unknown units. All numeric values and targets must come from the request. " + presentationInstruction("that names the subject");
export const responseSchema = {
  type: 'object',
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...{
      "segments": {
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
              "exclusiveMinimum": 0
            }
          },
          "required": ["label", "value"]
        },
        "minItems": 2,
        "maxItems": 6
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
  required: ["segments"]
};
export const options = {
  ...Object.fromEntries(["typography", "spacing", "palette"].map(key => [key, DESIGN_STYLE_OPTIONS[key]]))
};
export function validate(value) {
  requireObject(value, 'parameters');
  const content = {
    segments: requireList(value.segments, "parameters.segments", {
      min: 2,
      max: 6,
      noun: 'entries'
    }).map((entry0, index0) => {
      requireObject(entry0, "parameters.segments[" + index0 + "]");
      return {
        label: requiredText(entry0.label, "parameters.segments[" + index0 + "]" + ".label", {
          max: 28
        }),
        value: requiredNumber(entry0.value, "parameters.segments[" + index0 + "]" + ".value", {
          min: Number.MIN_VALUE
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
  requireDistinctText(content.segments.map(entry => entry.label), 'segments labels');
  requiredNumber(sumAmounts(content.segments.map(entry => entry.value)), 'segments total');
  if (content.suffix === '%') {
    if (content.prefix !== undefined) throw new TypeError('Percentage shares cannot have a prefix');
    requirePercentageTotal(content.segments.map(entry => entry.value), 'segments');
  }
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
