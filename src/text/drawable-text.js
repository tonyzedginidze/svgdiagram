const DISPLAY_VARIANTS = /[Ĳ\p{M}\u1100-\u11ff\u1680\u2000-\u200a\u2028\u2029\u202f\u205f]/u;

// Compose accented letters, Hangul jamo and voiced kana only at display time. Keep identifiers, references
// and editable values as supplied. The bundled faces have a regular and a nonbreaking space.
export function drawableText(text) {
  if (!DISPLAY_VARIANTS.test(text)) return text;
  return text.normalize("NFC")
    .replaceAll("Ĳ", "IJ")
    .replace(/[\u2028\u2029]/g, "\n")
    .replace(/[\u2007\u202f]/g, "\u00a0")
    .replace(/[\u1680\u2000-\u200a\u205f]/g, " ");
}

// Use the drawing language before measuring transformed headings and initials. The
// default is independent of the host locale. Turkish distinguishes i/İ from ı/I.
export function uppercaseText(text, language = "en") {
  return drawableText(text.normalize("NFC").toLocaleUpperCase(language));
}

// Body markup is serialized by React. Leave SVG attributes (including ids and paths) untouched.
export function drawableMarkup(markup) {
  if (!DISPLAY_VARIANTS.test(markup)) return markup;
  let visible = false;
  return markup.replace(/<(?:[^<>"']|"[^"]*"|'[^']*')*>|[^<]+/g, part => {
    if (!part.startsWith("<")) return visible ? drawableText(part) : part;
    if (/^<\/?(?:text|div)\b/.test(part)) visible = !part.startsWith("</") && !part.endsWith("/>");
    return part;
  });
}
