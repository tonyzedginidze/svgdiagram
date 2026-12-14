import { STABLE_RESPONSE_PROPERTIES, presentationText, requireObject, requiredText, seriesSchema, validSeries, DESIGN_STYLE_OPTIONS, presentationInstruction } from 'svgdiagram-ai/kit';
import { renderBody } from './chart-line-points-common-axis.jsx';
export const id = 'chart-line-points-common-axis';
const LIMITS = Object.freeze({
  "categories": [3, 10],
  "series": [1, 4],
  "nonnegative": false,
  "additive": false
});
export const systemInstruction = "Compare 1\u20134 complete series over 3\u201310 supplied equally spaced ordered categories with points and straight line segments. Each series has a distinct name up to 28 characters and exactly one finite value per category. Category labels up to 24 characters are distinct. Negative and zero values are valid. Do not imply observation at missing periods or invent dates or values. Optional prefix up to 3 characters and suffix up to 12 preserve supplied units; omit unknown units. All numeric values and targets must come from the request. " + presentationInstruction("that names the subject");
export const responseSchema = {
  type: 'object',
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...seriesSchema(LIMITS),
    prefix: {
      "type": "string",
      "minLength": 1,
      "maxLength": 3
    },
    suffix: {
      "type": "string",
      "minLength": 1,
      "maxLength": 12
    }
  },
  required: ['categories', 'series']
};
export const options = {
  ...Object.fromEntries(["cardShape", "typography", "spacing", "palette"].map(key => [key, DESIGN_STYLE_OPTIONS[key]]))
};
export function validate(value) {
  requireObject(value, 'parameters');
  const content = validSeries(value, LIMITS);
  requireObject(value, 'parameters');
  const units = {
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
  return {
    ...presentationText(value),
    ...content,
    ...units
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
