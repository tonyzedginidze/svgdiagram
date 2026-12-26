import React from "react";
import {
  FONT_WEIGHTS, StyleSolid, TYPE_SCALE, TextLines, accentShade, evenCeil, extrusionFaces, mixHex, roundCoordinate, seriesColors, styleGeometry, styleText, uppercaseText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Each term owns a slot this wide, slots gap apart; its letter fills at most fill of the slot.
const SLOT = Object.freeze({ width: 152, gap: 18, fill: 0.84 });
// The letters are set at most maxSize px, measured at probe px first; a column rises rise of the letter's cap height.
// The view looks down at the letter tops, squashing their depth by squash, from the left of the row, so each unit
// of depth recedes shear px to the right and the columns show their right walls.
const LETTER = Object.freeze({ probe: 100, maxSize: 190, weight: FONT_WEIGHTS.bold, rise: 0.62, squash: 0.5, shear: 0.2, pastel: 0.06 });
// The term's text stands this far above the tallest letter top, its title titleGap over its description.
const TEXT = Object.freeze({ gap: 26, titleGap: 4 });

export const initialOf = (title, language) => uppercaseText(title.normalize("NFC")[0], language);

function extentOf(points) {
  return {
    minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
    minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
  };
}

// The page reach of a letter's top face, as the view draws it from the origin: wide letters set the shared size.
function topReach(glyph) {
  const points = glyph.parts.flatMap((rings) => rings[0]);
  return extentOf(points.map(([x, y]) => [x - y * LETTER.shear, y * LETTER.squash]));
}

export function layoutAcronymLetters({ letters }, { measureText, glyphContours }, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const texts = letters.map((letter) => {
    const title = wrapLines(letter.title, { style: style.title, maxWidth: SLOT.width, wordCap: Infinity, measureText });
    const description = wrapLines(letter.description, { style: TYPE_SCALE.small, maxWidth: SLOT.width, wordCap: Infinity, measureText });
    return { title, description, height: title.height + TEXT.titleGap + description.height };
  });
  const slotWidth = Math.max(SLOT.width, ...texts.flatMap(({ title, description }) => [title.width, description.width]));
  const glyphOf = (letter, size) => glyphContours(initialOf(letter.title, measureText.language), { size, weight: LETTER.weight }).glyphs[0];
  const widest = Math.max(...letters.map((letter) => {
    const reach = topReach(glyphOf(letter, LETTER.probe));
    return reach.maxX - reach.minX;
  }));
  const size = Math.floor(Math.min(LETTER.maxSize, (SLOT.width * SLOT.fill * LETTER.probe) / widest));
  const glyphs = letters.map((letter) => glyphOf(letter, size));
  const cap = Math.max(...glyphs.map((glyph) => -Math.min(...glyph.parts.flatMap((rings) => rings[0].map(([, y]) => y)))));
  const rise = roundCoordinate(cap * LETTER.rise);

  const textHeight = Math.max(...texts.map((text) => text.height));
  const lettersTop = padding + textHeight + TEXT.gap;
  const slotCenter = (index) => padding + index * (slotWidth + SLOT.gap) + slotWidth / 2;
  // Every letter shares one baseline at v = 0 and one view; each is moved along u so its top centers on its slot.
  const view = (originY) => ([u, v, z]) => [roundCoordinate(u - v * LETTER.shear), roundCoordinate(originY + v * LETTER.squash - z)];
  const placed = glyphs.map((glyph, index) => {
    const reach = topReach(glyph);
    const shift = slotCenter(index) - (reach.minX + reach.maxX) / 2;
    return { index, parts: glyph.parts.map((rings) => rings.map((ring) => ring.map(([x, y]) => [x + shift, y]))) };
  });
  const top = Math.min(...placed.flatMap(({ parts }) => parts.flatMap((rings) => rings[0].map(([, v]) => v * LETTER.squash - rise))));
  const project = view(lettersTop - top);
  const solids = placed.map(({ index, parts }) => ({
    index,
    // Within a letter, parts farther back (smaller v) paint first.
    faces: [...parts].sort((a, b) => Math.max(...a[0].map(([, v]) => v)) - Math.max(...b[0].map(([, v]) => v)))
      .map((rings) => extrusionFaces(project, rings, 0, rise)),
  }));
  const drawn = extentOf(solids.flatMap(({ faces }) => faces.flatMap((face) => [face.top, ...face.sides.map((side) => side.points)]).flat()));
  const labels = texts.map((text, index) => ({ index, text, x: roundCoordinate(slotCenter(index)), titleY: padding, descriptionY: padding + text.title.height + TEXT.titleGap }));
  const right = padding + letters.length * slotWidth + (letters.length - 1) * SLOT.gap;
  return {
    width: evenCeil(Math.max(right, drawn.maxX) + padding),
    height: evenCeil(drawn.maxY + padding),
    solids, labels,
  };
}

export function AcronymLettersBody({ layout, options }) {
  const theme = useTheme();
  const tones = seriesColors(layout.solids.length, { palette: options.palette || theme.colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    {layout.solids.map((solid) => solid.faces.map((faces, part) => (
      <StyleSolid key={`${solid.index}-${part}`} faces={faces} color={mixHex(tones[solid.index], theme.colors.surface, LETTER.pastel)} treatment={paint} />
    )))}
    {layout.labels.map((label) => <g key={label.index}>
      <TextLines textLines={label.text.title} x={label.x} y={label.titleY} anchor="middle" textColor={accentShade(tones[label.index], theme)} />
      <TextLines textLines={label.text.description} x={label.x} y={label.descriptionY} anchor="middle" textColor={theme.colors.muted} />
    </g>)}
  </g>;
}
