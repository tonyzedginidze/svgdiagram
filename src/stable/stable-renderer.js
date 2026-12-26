import { supportedStyleOptions } from "../styles/style-presets.js";
import { diagramContent, renderBodyMarkup } from "../export/compose-diagram.js";
import { loadFont } from "../fonts/load-font.js";
import { textLanguage } from "../fonts/font-families.js";
import { diagramLabels } from "../library/diagram-labels.js";
import { diagramLanguage } from "../library/diagram-languages.js";
import { loadStableDefinition } from "../library/design-library.js";
import { OptionError, resolveOptions } from "../options/option-schema.js";
import { withTheme } from "../themes/theme-context.js";
import { resolveTheme, themeOptionDefaults } from "../themes/themes.js";
import { resolveStyleTheme } from "./design-styles.js";
import { validateStableParameters, withLabelLanguage } from "./parameter-validation.js";
import { assertStableDefinition } from "./stable-definition.js";

export class StableInvalidParametersError extends Error {
  constructor(message) {
    super(message);
    this.name = "StableInvalidParametersError";
    this.code = "invalid_parameters";
  }
}

// Options the caller leaves unset take the theme's colors, then the design's defaults.
function designOptions(definition, options, theme) {
  const schema = definition.options ?? {};
  try {
    const treatment = supportedStyleOptions(schema, theme.options);
    return resolveOptions(schema, { ...treatment, ...themeOptionDefaults(schema, theme), ...options });
  } catch (error) {
    if (error instanceof OptionError) throw new StableInvalidParametersError(`Stable design ${definition.id} ${error.message}`);
    throw error;
  }
}

const RENDER_FIELDS = ["body", "width", "height", "text"];

// A stable design renders its body and text parts under a theme (from resolveTheme; its primitives take the theme's
// material and the design's colors default to the theme's) with the chosen design options, and nothing about how the
// diagram is framed: that is chosen at export. Rendering needs no browser, so other options are a cheap re-render.
export async function renderStableWithDefinition(definition, parameters, { theme = resolveTheme(), fontId = theme.fontId, options, language } = {}) {
  assertStableDefinition(definition);
  language = diagramLanguage(language);
  let validated;
  try {
    validated = validateStableParameters(definition, parameters, language);
  } catch (error) {
    throw new StableInvalidParametersError(error instanceof Error ? error.message : "Stable design parameters are invalid");
  }
  const resolved = designOptions(definition, options, theme);
  const styledTheme = resolveStyleTheme(theme, resolved);
  const locale = language ?? textLanguage(undefined, JSON.stringify(validated));
  const font = await loadFont(fontId, locale);
  const label = await diagramLabels(locale, definition.id);
  const rendered = await withLabelLanguage(locale, () => definition.render(validated, {
    fontId, measureText: font.measureText, glyphContours: font.glyphContours,
    options: resolved, theme: styledTheme, label,
  }));
  const unknown = Object.keys(rendered).filter((field) => !RENDER_FIELDS.includes(field));
  if (unknown.length) throw new TypeError(`Stable ${definition.id} render may only return ${RENDER_FIELDS.join(", ")}; received ${unknown.join(", ")}`);
  const { body, width, height, text } = rendered;
  return diagramContent({ fontId, language: locale, markup: renderBodyMarkup(withTheme(styledTheme, body)), width, height, text });
}

export async function renderStableDesign(designId, parameters, { libraryDirectory, ...options } = {}) {
  return renderStableWithDefinition(await loadStableDefinition(designId, { libraryDirectory }), parameters, options);
}
