import React from "react";
import {
  BULLET, BULLET_GEOMETRY, Bullet, FONT_WEIGHTS, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, accentShade, boxFaces, castShadow, contactShadow, evenCeil, flatFaceTransform, isometricPaintOrder,
  isometricProjection, measureBulletNumber, measureLines, mixHex, prismFaceFills, roundCoordinate, scopedId, styleGeometry, styleText, textOn, uppercaseText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";
import { crosswordGrid } from "./crossword-grid.js";

// The hub runs across along -v, up and to the right on the page, and each satellite down along +u, so every word reads
// left to right. One grid cell along u and v, the tile standing inset in it, and the projection's page units per grid pixel.
const GRID = Object.freeze({ cell: 40, inset: 2.5, unitX: Math.cos(Math.PI / 6), unitY: 0.5, unitZ: 1 });
const TILE = GRID.cell - GRID.inset * 2;
// Tile thickness: the hub word's tiles stand taller than the words crossing it.
const HEIGHT = Object.freeze({ hub: 15, satellite: 10 });
// How far toward the surface a satellite tile's color is mixed from the accent.
const SATELLITE_MIX = 0.72;
// The letter set on each tile's top, and the clue number in a word's first tile, its top-left corner inset.
const LETTER = Object.freeze({ size: 19, weight: FONT_WEIGHTS.bold, lineSpacing: 19 });
const NUMBER = Object.freeze({ size: 10, weight: FONT_WEIGHTS.bold, lineSpacing: 11, inset: 3 });
// The floor's contact band reach around a tile, in grid pixels.
const CONTACT = 1.5;
// The clue list: its text width, its gap from the grid, between clues, and between the hub clue and the rest.
const CLUES = Object.freeze({ width: 236, gap: 32, between: 12, hubGap: 20, titleGap: 2 });

const project = isometricProjection({ x: 0, y: 0, unitX: GRID.unitX, unitY: GRID.unitY, unitZ: GRID.unitZ });

function extentOf(points) {
  return {
    minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
    minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
  };
}

function gridTiles(grid) {
  const numbers = new Map(grid.downs.map((down) => [`${down.row},${down.column}`, down.number]));
  const tile = (kind, row, column, letter) => ({ kind, row, column, letter, number: numbers.get(`${row},${column}`) });
  return [
    ...[...grid.hub].map((letter, column) => tile("hub", 0, column, letter)),
    ...grid.downs.flatMap((down) => [...down.word].map((letter, at) => tile("satellite", down.row + at, down.column, letter)).filter((cell) => cell.row !== 0)),
  ];
}

export function layoutCrosswordTiles({ hub, satellites }, { measureText }, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const grid = crosswordGrid(hub.label, satellites.map((satellite) => satellite.label), measureText.language);
  const prototypes = Object.fromEntries(Object.entries(HEIGHT).map(([kind, height]) => [kind, boxFaces(project, [GRID.inset, GRID.inset, 0], [TILE, TILE, height])]));
  const cellAt = ({ row, column }) => [row * GRID.cell, -column * GRID.cell];
  const placed = isometricPaintOrder(gridTiles(grid).map((tile) => {
    const [u, v] = cellAt(tile);
    return { at: [u + GRID.inset, v + GRID.inset, 0], size: [TILE, TILE, HEIGHT[tile.kind]], tile };
  })).map(({ at, size, tile }) => {
    const footprint = [[at[0], at[1]], [at[0] + TILE, at[1]], [at[0] + TILE, at[1] + TILE], [at[0], at[1] + TILE]];
    const letter = measureLines([tile.letter], { style: LETTER, measureText });
    const number = tile.number && measureLines([String(tile.number)], { style: NUMBER, measureText });
    // Full-width characters need a little more room beside the clue number.
    const inset = number && letter.width > TILE / 2 ? 2 : NUMBER.inset;
    const letterX = number && letter.width > TILE / 2
      ? Math.max(TILE / 2, inset + number.width + 2 + letter.width / 2)
      : TILE / 2;
    return {
      ...tile, shift: project([...cellAt(tile), 0]),
      top: flatFaceTransform(project, [at[0], at[1] + TILE, size[2]], [0, -1], [1, 0]),
      cast: castShadow(project, footprint, 0, size[2]), contact: contactShadow(project, footprint, 0, CONTACT),
      letter, number, letterX, inset,
    };
  });
  const drawn = extentOf(placed.flatMap((tile) => [
    ...Object.values(prototypes[tile.kind]).flat().map(([x, y]) => [x + tile.shift[0], y + tile.shift[1]]), ...tile.cast, ...tile.contact,
  ]));
  const gridHeight = drawn.maxY - drawn.minY;

  const clue = (word, number, kind) => {
    const bullet = number && measureBulletNumber(number, { measureText });
    const title = wrapLines(uppercaseText(word.label, measureText.language), { style: style.title, maxWidth: CLUES.width, measureText });
    const description = wrapLines(word.description, { style: TYPE_SCALE.small, maxWidth: CLUES.width, measureText });
    return { kind, number, bullet, title, description, height: title.height + CLUES.titleGap + description.height };
  };
  const clues = [
    clue(hub, undefined, "hub"),
    ...[...grid.downs].sort((a, b) => a.number - b.number).map((down) => clue(satellites[down.index], down.number, "satellite")),
  ];
  const listHeight = clues.reduce((sum, item, index) => sum + item.height + (index ? (index === 1 ? CLUES.hubGap : CLUES.between) : 0), 0);
  const height = Math.max(gridHeight, listHeight);
  const gridOrigin = [roundCoordinate(padding - drawn.minX), roundCoordinate(padding + (height - gridHeight) / 2 - drawn.minY)];
  const listX = roundCoordinate(padding + drawn.maxX - drawn.minX + CLUES.gap);
  let y = padding + (height - listHeight) / 2;
  const listed = clues.map((item, index) => {
    if (index) y += index === 1 ? CLUES.hubGap : CLUES.between;
    const top = roundCoordinate(y);
    y += item.height;
    return { ...item, x: listX, y: top, textX: listX + BULLET_GEOMETRY.number.width + BULLET.gap };
  });
  return {
    width: evenCeil(listX + Math.max(...listed.map((item) => BULLET_GEOMETRY.number.width + BULLET.gap + Math.max(item.title.width, item.description.width))) + padding),
    height: evenCeil(height + padding * 2),
    gridOrigin, prototypes, tiles: placed, clues: listed,
  };
}

export function CrosswordTilesBody({ layout, options }) {
  const theme = useTheme(), accent = theme.colors.accent;
  const colors = { hub: accent, satellite: mixHex(accent, theme.colors.surface, SATELLITE_MIX) };
  const inks = Object.fromEntries(Object.entries(colors).map(([kind, color]) => [kind, textOn(prismFaceFills(color, theme).top)]));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const ids = Object.fromEntries(Object.keys(layout.prototypes).map((kind) => [kind, scopedId("crossword-tile", [kind, colors[kind], HEIGHT[kind]])]));
  return <g>
    <defs>
      {Object.entries(layout.prototypes).map(([kind, faces]) => <g key={kind} id={ids[kind]}><StyleSolid faces={faces} color={colors[kind]} treatment={paint} /></g>)}
    </defs>
    <g transform={`translate(${layout.gridOrigin[0]} ${layout.gridOrigin[1]})`}>
      {layout.tiles.map((tile) => <SolidShadow key={`cast-${tile.row}-${tile.column}`} kind="cast" points={tile.cast} />)}
      {layout.tiles.map((tile) => <SolidShadow key={`contact-${tile.row}-${tile.column}`} kind="contact" points={tile.contact} />)}
      {layout.tiles.map((tile) => <g key={`${tile.row}-${tile.column}`}>
        <use href={`#${ids[tile.kind]}`} x={tile.shift[0]} y={tile.shift[1]} />
        <g transform={tile.top}>
          <TextLines textLines={tile.letter} x={tile.letterX} y={(TILE - LETTER.lineSpacing) / 2} anchor="middle" textColor={inks[tile.kind]} />
          {tile.number && <TextLines textLines={tile.number} x={tile.inset} y={tile.inset} textColor={inks[tile.kind]} />}
        </g>
      </g>)}
    </g>
    {layout.clues.map((item) => <g key={item.number ?? item.kind}>
      {item.bullet && <Bullet kind="number" number={item.bullet} x={item.x} y={item.y} lineSpacing={item.title.style.lineSpacing} color={accent} />}
      <TextLines textLines={item.title} x={item.textX} y={item.y} textColor={item.kind === "hub" ? accentShade(accent, theme) : theme.colors.strong} />
      <TextLines textLines={item.description} x={item.textX} y={item.y + item.title.height + CLUES.titleGap} textColor={theme.colors.muted} />
    </g>)}
  </g>;
}
