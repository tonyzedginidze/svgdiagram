import { STABLE_RESPONSE_PROPERTIES, presentationText, requireObject, requiredText, seriesSchema, validSeries, DESIGN_STYLE_OPTIONS, presentationInstruction } from 'svgdiagram-ai/kit';
import { renderBody } from './chart-area-zero-baseline.jsx';
export const id = 'chart-area-zero-baseline';
const LIMITS = Object.freeze({
  "categories": [3, 10],
  "series": [1, 4],
  "nonnegative": true,
  "additive": false
});
export const systemInstruction = "Compare 1\u20134 complete nonnegative series over 3\u201310 supplied equally spaced ordered categories as overlapping filled areas from zero, with point and line boundaries. Areas overlap; they are not stacked totals. Each distinct series name is up to 28 characters, every category up to 24, with exactly one finite nonnegative value per category. Optional prefix up to 3 characters and suffix up to 12 preserve supplied units; omit unknown units. All numeric values and targets must come from the request. " + presentationInstruction("that names the subject");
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
