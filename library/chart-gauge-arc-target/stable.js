import { STABLE_RESPONSE_PROPERTIES, presentationText, requireObject, requiredText, requiredNumber, DESIGN_STYLE_OPTIONS, presentationInstruction } from 'svgdiagram-ai/kit';
import { renderBody } from './chart-gauge-arc-target.jsx';
export const id = 'chart-gauge-arc-target';
export const systemInstruction = "Show a supplied finite value on an explicitly bounded semicircular scale. Finite start must be less than finite end, and value must lie within those bounds. Label up to 28 characters names the measure. An optional finite target within the same bounds adds a tick and a labeled target; give targetLabel up to 16 characters exactly when target is given, naming it in the request's own terms and language, such as Target or Goal. Never invent bounds or a target. Optional prefix up to 3 characters and suffix up to 12 preserve supplied units; omit unknown units. All numeric values and targets must come from the request. " + presentationInstruction("that names the subject");
export const responseSchema = {
  type: 'object',
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...{
      "start": {
        "type": "number"
      },
      "end": {
        "type": "number"
      },
      "value": {
        "type": "number"
      },
      "target": {
        "type": "number"
      },
      "label": {
        "type": "string",
        "minLength": 1,
        "maxLength": 28
      },
      "targetLabel": {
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
  required: ["start", "end", "value", "label"]
};
export const options = {
  ...Object.fromEntries(["typography", "spacing"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: {
    type: "color",
    label: "Accent",
    optional: true
  }
};
export function validate(value) {
  requireObject(value, 'parameters');
  const content = {
    start: requiredNumber(value.start, "parameters.start", {
      min: -Infinity
    }),
    end: requiredNumber(value.end, "parameters.end", {
      min: -Infinity
    }),
    value: requiredNumber(value.value, "parameters.value", {
      min: -Infinity
    }),
    ...(value.target !== undefined && {
      target: requiredNumber(value.target, "parameters.target", {
        min: -Infinity
      })
    }),
    label: requiredText(value.label, "parameters.label", {
      max: 28
    }),
    ...(value.targetLabel !== undefined && {
      targetLabel: requiredText(value.targetLabel, "parameters.targetLabel", {
        max: 16
      })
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
  if (content.start >= content.end) throw new TypeError('start must be less than end');
  requiredNumber(content.value, 'value', {
    min: content.start,
    max: content.end
  });
  if (content.target !== undefined) requiredNumber(content.target, 'target', {
    min: content.start,
    max: content.end
  });
  if ((content.targetLabel === undefined) !== (content.target === undefined)) throw new TypeError('Give targetLabel exactly when target is given');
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
