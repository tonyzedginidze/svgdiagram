import { requireList, requireObject, requiredText, requireDistinctText } from './parameter-validation.js';
import { requiredNumber } from './chart-parameters.js';
import { sumAmounts } from '../layout/amount-sum.js';

export function seriesSchema({ categories: [minCategories, maxCategories], series: [minSeries, maxSeries], nonnegative = false }) {
  return {
    categories: { type: 'array', minItems: minCategories, maxItems: maxCategories, items: { type: 'string', minLength: 1, maxLength: 24 } },
    series: { type: 'array', minItems: minSeries, maxItems: maxSeries, items: { type: 'object', properties: {
      name: { type: 'string', minLength: 1, maxLength: 28 },
      values: { type: 'array', minItems: minCategories, maxItems: maxCategories, items: { type: 'number', ...(nonnegative && { minimum: 0 }) } },
    }, required: ['name', 'values'] } },
  };
}

export function validSeries(value, limits) {
  const categories = requireList(value.categories, 'categories', { min: limits.categories[0], max: limits.categories[1], noun: 'categories' })
    .map((label, i) => requiredText(label, `categories[${i}]`, { max: 24 }));
  requireDistinctText(categories, 'categories');
  const series = requireList(value.series, 'series', { min: limits.series[0], max: limits.series[1], noun: 'series' }).map((entry, i) => {
    const field = `series[${i}]`;
    requireObject(entry, field);
    const values = requireList(entry.values, `${field}.values`, { min: categories.length, max: categories.length, noun: 'corresponding values' })
      .map((number, j) => requiredNumber(number, `${field}.values[${j}]`, { min: limits.nonnegative ? 0 : -Infinity }));
    return { name: requiredText(entry.name, `${field}.name`, { max: 28 }), values };
  });
  requireDistinctText(series.map(entry => entry.name), 'series names');
  if (limits.additive) categories.forEach((_, i) => requiredNumber(sumAmounts(series.map(entry => entry.values[i])), `categories[${i}] total`));
  return { categories, series };
}
