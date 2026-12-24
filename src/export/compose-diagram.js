import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { resolveFont, textLanguage } from "../fonts/font-families.js";
import { diagramLabels } from "../library/diagram-labels.js";
import { loadFont } from "../fonts/load-font.js";
import { drawableMarkup } from "../text/drawable-text.js";
import { Composition } from "./composition/composition.jsx";
import { computeCompositionLayout } from "./composition/composition-layout.js";
import { CompositionError } from "./composition/composition-error.js";
import { ALIGN_CHOICES, DEFAULT_PADDING } from "./composition/composition-options.js";
import { TEXT_PARTS } from "./composition/composition-style.js";
import { GROUND_IDS } from "../themes/themes.js";

// The body alone: no text, no padding, transparent.
export const BODY_ONLY_EXPORT = Object.freeze({
  background: "transparent", padding: 0, text: Object.freeze({ title: false, subtext: false, caption: false }),
});
// The options an export of a diagram takes, as an option schema for generated controls: one of its theme's grounds or a
// custom background (a color, "transparent", or a gradient, validated by the composition), which themeExport turns
// into the composition's background and text tone, and the canvas.
export const EXPORT_OPTIONS = Object.freeze({
  text: { type: "parts", parts: TEXT_PARTS, label: "Text", default: {} },
  ground: { type: "choice", choices: GROUND_IDS, label: "Theme background", optional: true },
  background: { type: "json", label: "Custom background", optional: true, example: { angle: 135, stops: [{ color: "#eef2ff", at: 0 }, { color: "#e0f2fe", at: 1 }] } },
  align: { type: "choice", choices: ALIGN_CHOICES, label: "Align", default: "left" },
  padding: { type: "number", min: 0, max: 160, step: 4, label: "Padding", default: DEFAULT_PADDING },
  width: { type: "number", min: 64, max: 5000, step: 1, label: "Width", optional: true },
  height: { type: "number", min: 64, max: 5000, step: 1, label: "Height", optional: true },
});

const SVG_WRAPPER = /^<svg>([\s\S]*)<\/svg>$/;

// Serializes body elements inside an <svg> parent so React treats them as SVG (keeping camelCase tags such as
// linearGradient), then returns only the children.
export function renderBodyMarkup(element) {
  return renderToStaticMarkup(React.createElement("svg", null, element)).match(SVG_WRAPPER)[1];
}

// Generation produces diagram content: the font it was measured with, a measured body, and its text parts. How it is
// framed (background, padding, alignment, canvas) is never part of it; composeDiagram decides that at export.
export function diagramContent({ fontId, markup, width, height, text = {}, textPlacement, renderedText, language }) {
  resolveFont(fontId);
  if (typeof markup !== "string" || !markup.trim()) throw new TypeError("Diagram body markup must be a non-empty string");
  for (const [name, value] of Object.entries({ width, height })) {
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) throw new TypeError(`Diagram body ${name} must be a positive finite number`);
  }
  const parts = {};
  for (const part of TEXT_PARTS) {
    const value = text[part];
    if (value === undefined || value === null) continue;
    if (typeof value !== "string") throw new TypeError(`Diagram ${part} must be a string`);
    if (value.trim()) parts[part] = value.trim();
  }
  if (textPlacement !== undefined && textPlacement !== "body") throw new TypeError("textPlacement must be body");
  if (renderedText !== undefined) resolveExportText({}, renderedText);
  return { fontId, ...(language && { language }), body: { markup: drawableMarkup(markup), width, height }, text: parts, ...(textPlacement === "body" && { textPlacement, renderedText: renderedText ?? parts }) };
}

// Export text starts from the content's parts: a string replaces a part, false hides it.
export function resolveExportText(contentText, overrides = {}) {
  if (!overrides || typeof overrides !== "object" || Array.isArray(overrides)) throw new CompositionError("text must be an object");
  const text = { ...contentText };
  for (const [part, value] of Object.entries(overrides)) {
    if (!TEXT_PARTS.includes(part)) throw new CompositionError(`Unknown text part: ${part}`);
    if (value === false) delete text[part];
    else if (typeof value === "string") text[part] = value;
    else if (value !== undefined) throw new CompositionError(`text.${part} must be a string or false`);
  }
  return text;
}

// Presentation is chosen at export, so the same content can be exported with or without its text, left or centered, on a
// solid color or transparent, at any padding and canvas size, without generating it again.
export async function composeDiagram(content, { text, ...options } = {}) {
  const { fontId, body, text: contentText, textPlacement, renderedText } = diagramContent({ fontId: content?.fontId, ...content?.body, text: content?.text, textPlacement: content?.textPlacement, renderedText: content?.renderedText });
  const visibleText = resolveExportText(contentText, text);
  if (textPlacement === "body" && Object.entries(visibleText).some(([part, value]) => value !== (renderedText[part] ?? ""))) {
    throw new CompositionError("Render the creative body with the edited text before composing it");
  }
  const hiddenText = textPlacement === "body" ? TEXT_PARTS.filter(part => !visibleText[part]) : [];
  const hostText = textPlacement === "body" ? {} : visibleText;
  const language = textLanguage(content.language, body.markup + Object.values(visibleText).join(""));
  const font = await loadFont(fontId, language);
  const layout = computeCompositionLayout({
    bodyWidth: body.width,
    bodyHeight: body.height,
    measureText: font.measureText,
    text: hostText,
    ...options,
  });
  // A hidden heading can still name the image for screen readers. A replacement takes precedence.
  const heading = visibleText.title ?? contentText.title;
  const label = heading?.trim() ? heading : (await diagramLabels(language))("Diagram");
  const render = (fontCss) => renderToStaticMarkup(React.createElement(Composition, {
    layout,
    font,
    fontCss,
    label,
    hiddenText,
    description: visibleText.subtext ?? contentText.subtext,
    bodyMarkup: body.markup,
    language,
  }));
  // The composition is drawn once without fonts to find every character and weight it draws, then with exactly those.
  const svg = render(await font.cssFor(render("")));
  return { svg, width: layout.width, height: layout.height };
}
