import { loadStableDefinition } from "../library/design-library.js";
import { renderStableDesign } from "../stable/stable-renderer.js";
import { builtInStyle, styleDesignOptions } from "../styles/style-presets.js";
import { resolveTheme } from "../themes/themes.js";
import { composeDiagram } from "./compose-diagram.js";
import { textLanguage } from "../fonts/font-families.js";

// A contributed documentation diagram: one published stable design in a built-in style, on white with no canvas text.
export async function renderSourceDiagram(config, { parameters, title, description }) {
  const preset = builtInStyle(config.style || "clean");
  const appearance = config.appearance || preset.settings.appearance;
  const settings = { ...preset.settings, appearance, palette: config.palette || preset.settings.palette };
  const theme = resolveTheme({ appearance, palette: settings.palette });
  const fontId = config.font || "inter";
  const library = { libraryDirectory: config.libraryDirectory };
  const content = await renderStableDesign(config.design, parameters, {
    ...library, theme, fontId, language: textLanguage(config.language, JSON.stringify([parameters, title, description, config.export?.text])),
    options: styleDesignOptions((await loadStableDefinition(config.design, library)).options, settings, config.options || {}),
  });
  const background = config.background ?? (appearance === "dark" ? theme.grounds[0].background : "#ffffff");
  const tone = background === "transparent" ? (appearance === "dark" ? "light" : "dark") : "auto";
  const output = await composeDiagram({ ...content, text: { title, subtext: description } }, {
    background, tone, padding: 20,
    text: { title: false, subtext: false, caption: false }, ...config.export,
  });
  return { svg: output.svg, width: output.width, height: output.height };
}
