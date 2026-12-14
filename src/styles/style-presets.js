import { DESIGN_STYLE_OPTIONS, TIMELINE_STYLE_OPTIONS, resolveStyleTheme, styleOptionSchema } from '../stable/design-styles.js';
import { normalizePalette, resolveTheme } from '../themes/themes.js';
import { FONT_IDS } from '../fonts/font-families.js';
import { assertOptionSchema, resolveOptions } from '../options/option-schema.js';
import { paletteStyleOptions } from '../stable/style-palette.js';

export const STYLE_OPTIONS = Object.freeze(Object.fromEntries(Object.entries({ ...DESIGN_STYLE_OPTIONS, ...TIMELINE_STYLE_OPTIONS }).filter(([key]) => key !== 'palette')));
export const DEFAULT_STYLE_ID = 'clean';

export function normalizeStyleOptions(options = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new TypeError('Style options must be an object');
  const unknown = Object.keys(options).filter(key => !STYLE_OPTIONS[key]);
  if (unknown.length) throw new TypeError(`Unsupported style options: ${unknown.join(', ')}`);
  return resolveOptions(STYLE_OPTIONS, options);
}

export function normalizeStyleSettings(settings) {
  if (!settings || typeof settings !== 'object' || Array.isArray(settings) || Object.keys(settings).some(key => !['appearance', 'fontId', 'palette', 'options'].includes(key))) throw new TypeError('A style contains appearance, fontId, palette, and options');
  if (!FONT_IDS.includes(settings.fontId)) throw new TypeError('Choose a supported style font');
  resolveTheme({ appearance: settings.appearance, palette: settings.palette });
  return { appearance: settings.appearance || 'light', fontId: settings.fontId, palette: normalizePalette(settings.palette), options: normalizeStyleOptions(settings.options) };
}

const authored = (id, label, description, palette, options = {}, fontId = 'inter') => Object.freeze({ id, label, description, settings: normalizeStyleSettings({ appearance: 'light', fontId, palette, options }) });
export const BUILTIN_STYLES = Object.freeze([
  authored('clean', 'Clean', 'Crisp outlines, compact spacing, and restrained blue accents.', ['#2563eb', '#64748b', '#0891b2'], { spacing: 'compact', alignment: 'start', borderWeight: 'fine', iconSize: 'md' }),
  authored('mono', 'Mono', 'Neutral colors, square cards, and fine rules for documentation.', ['#334155', '#64748b', '#94a3b8'], { cardShape: 'square', borderWeight: 'fine', typography: 'balanced', alignment: 'start', spacing: 'compact', iconShape: 'square', iconSize: 'md', markerKind: 'hollow', markerSize: 'sm', lineWeight: 'fine' }, 'source-sans-3'),
  authored('color', 'Color', 'Flat pastel cards, clear labels, and solid connectors for presentations.', ['#3b82f6', '#14b8a6', '#f59e0b', '#f43f5e', '#8b5cf6'], { cardShape: 'rounded', cardFill: 'tinted', colors: 'palette', borderWeight: 'none', typography: 'balanced', alignment: 'start', spacing: 'compact', iconShape: 'circle', iconSize: 'md', markerKind: 'solid', lineStyle: 'solid' }),
  authored('glass', 'Glass', 'Cool tinted panels, layered rims, and subtle gradients.', ['#6366f1', '#0891b2', '#8b5cf6'], { cardShape: 'soft', cardFill: 'tinted', colors: 'palette', finish: 'glass', borderWeight: 'fine', iconShape: 'circle', iconPaint: 'tint', spacing: 'balanced' }),
]);
export const BUILTIN_STYLE_IDS = Object.freeze(BUILTIN_STYLES.map(style => style.id));
export function builtInStyle(id = DEFAULT_STYLE_ID) {
  const style = BUILTIN_STYLES.find(item => item.id === id);
  if (!style) throw new TypeError(`Unknown style: ${id}`);
  return structuredClone(style);
}
export function resolveRuntimeStyle({ appearance, palette, options = builtInStyle().settings.options } = {}) {
  return resolveStyleTheme(resolveTheme({ appearance, palette: palette || builtInStyle().settings.palette }), normalizeStyleOptions(options));
}
// The style options a design's schema supports, from the default built-in style unless given.
export function supportedStyleOptions(schema = {}, options = builtInStyle().settings.options) {
  assertOptionSchema(schema, 'Design style');
  return Object.fromEntries(Object.entries(options).filter(([key]) => schema[key]));
}
// Deterministic verification recipes over the default built-in style, covering every supported choice; never generated user styles.
export function styleFixtures(options) {
  const schema = styleOptionSchema(options);
  const baseline = resolveOptions(schema, supportedStyleOptions(schema));
  const recipes = [
    ['Outlined', {}],
    ['Soft', { colors: 'palette', cardShape: 'soft', cardFill: 'tinted', shadow: 'lift', lineStyle: 'dotted', iconShape: 'circle', iconSize: 'xl', spacing: 'generous', finish: 'gradient', columns: 2, markerKind: 'double', markerSize: 'lg' }],
    ['Accent', { colors: 'palette', cardFill: 'solid', borderWeight: 'bold', shadow: 'offset', typography: 'poster', iconShape: 'hexagon', iconPaint: 'solid', iconShell: false, alignment: 'start', columns: 3, markerKind: 'solid', lineWeight: 'bold' }],
    ['Editorial', { typography: 'compact', cardShape: 'square', shadow: 'inset', iconShape: 'square', iconSize: 'md', iconShell: false, spacing: 'compact', alignment: 'start', lineStyle: 'dashed', markerKind: 'hollow', markerSize: 'sm', lineWeight: 'fine', finish: 'glass' }],
  ];
  return recipes.map(([label, values]) => ({ label, description: 'A supported starting treatment.', fontId: label === 'Soft' ? 'source-sans-3' : 'inter', options: { ...baseline, ...Object.fromEntries(Object.entries(values).filter(([key, value]) => key in schema && (!schema[key].choices || schema[key].choices.includes(value)))) } }));
}
export function styleDesignOptions(schema = {}, settings, overrides = {}) {
  const values = resolveOptions(schema, { ...supportedStyleOptions(schema, settings.options), ...overrides });
  return paletteStyleOptions({ ...values, ...(schema.accent && { accent: settings.palette[0] }), ...(schema.palette && { palette: settings.palette }), ...(schema.accents && { accents: Array.from({ length: schema.accents.count || schema.accents.min || settings.palette.length }, (_, index) => settings.palette[index % settings.palette.length]) }) }, settings.palette);
}
export function styleSettingsOf(generation) {
  return normalizeStyleSettings({ appearance: generation.appearance, fontId: generation.fontId, palette: generation.styling.palette, options: generation.styling.options });
}
