import React from "react";
import {
  englishLabels,
  STATUS_TONES, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, accentShade, amountFormatter, boxFaces, castShadow, contactShadow, countShareText, evenCeil,
  extrusionFaces, mixHex, paletteColor, roundCoordinate, scopedId, seededRandom, styleGeometry, styleText, sumAmounts, unionParts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// How many squares a bar may hold, the row counts it may break into (in order of preference) and its column range.
export const BAR = Object.freeze({ squares: { min: 12, max: 40 }, rows: [4, 3, 5], columns: { min: 3, max: 10 } });
// Page offset of one floor unit along the bar (u, straight across the page) and toward the viewer (v); z is straight up.
const VIEW = Object.freeze({ u: [1, 0], v: [-0.5, 0.55] });
// One square's cell; the groove left around its raised pillow; the pillow's bevel run and rise; the slab under the pillows.
const SQUARE = Object.freeze({ size: 36, groove: 2.5, bevel: 6, rise: 5, slab: 7 });
// The foil sheet: its margin around the whole bar, its thickness, and how far its torn right edge wanders.
const FOIL = Object.freeze({ margin: 10, height: 1.5, tear: 10, tears: 7, seed: 11 });
// The empty end of the paper wrapper: its length along the bar, its margin around the foil, wall thickness and height.
const WRAPPER = Object.freeze({ length: 64, margin: 12, wall: 3, height: 17 });
// The clear floor between the foil's front edge and the broken pieces; the page gap between neighbouring pieces' slots.
const PILE = Object.freeze({ gap: 46, spread: 22 });
// Label widths for a piece and for the bar's two blocks; the gap between a solid and its label; the gap between lines.
const LABEL = Object.freeze({ width: 130, barWidth: 220, gap: 14, lineGap: 2, spread: 28 });
// How far the chocolate darkens from a warm amber-rose toward the theme's dark role, the slab below the pillows a little more.
const COCOA = Object.freeze({ rose: 0.35, dark: 0.6, slab: 0.2 });

export function barRows(count) {
  return BAR.rows.find((rows) => count % rows === 0 && count / rows >= BAR.columns.min && count / rows <= BAR.columns.max);
}

const projectAt = (x, y) => ([u, v, z]) => [roundCoordinate(x + u * VIEW.u[0] + v * VIEW.v[0]), roundCoordinate(y + u * VIEW.u[1] + v * VIEW.v[1] - z)];

// The direction toward the viewer in [u, v, z]: the one the projection flattens to a point, pointing up.
const toViewer = (() => {
  const du = -VIEW.v[0] / VIEW.u[0];
  return [du, 1, du * VIEW.u[1] + VIEW.v[1]];
})();

// Cells [column, row] of a piece of count squares in columns of rows, filled column by column; a part column keeps to
// the back (the bar, broken at its end) or the front (a broken-off piece, so every piece's front edge lines up).
function pieceCells(count, rows, partAtFront) {
  const full = Math.floor(count / rows), part = count % rows;
  return Array.from({ length: count }, (_, index) => {
    const column = Math.floor(index / rows), row = index % rows;
    return [column, column === full && partAtFront ? rows - part + row : row];
  });
}

const cellSquare = ([column, row], [u, v]) => {
  const s = SQUARE.size, left = u + column * s, back = v + row * s;
  return [[left, back], [left + s, back], [left + s, back + s], [left, back + s]];
};

const columnFootprints = (cells, origin) => {
  const columns = new Map();
  cells.forEach(([column, row]) => columns.set(column, [...(columns.get(column) ?? []), row]));
  return [...columns].map(([column, rows]) => {
    const s = SQUARE.size, left = origin[0] + column * s, back = origin[1] + Math.min(...rows) * s, front = origin[1] + (Math.max(...rows) + 1) * s;
    return [[left, back], [left + s, back], [left + s, front], [left, front]];
  });
};

// One raised square's visible facets as page offsets from its cell's back-left corner on the slab: the top and each
// bevel facing the viewer, tagged with the face it shades like.
function pillowFacets() {
  const project = projectAt(0, 0), h = SQUARE.rise;
  const a = SQUARE.groove, b = SQUARE.size - SQUARE.groove, c = a + SQUARE.bevel, d = b - SQUARE.bevel;
  const facets = [
    { shade: "back", normal: [0, -h, SQUARE.bevel], points: [[a, a, 0], [b, a, 0], [d, c, h], [c, c, h]] },
    { shade: "side", normal: [-h, 0, SQUARE.bevel], points: [[a, b, 0], [a, a, 0], [c, c, h], [c, d, h]] },
    { shade: "right", normal: [h, 0, SQUARE.bevel], points: [[b, a, 0], [b, b, 0], [d, d, h], [d, c, h]] },
    { shade: "front", normal: [0, h, SQUARE.bevel], points: [[b, b, 0], [a, b, 0], [c, d, h], [d, d, h]] },
    { shade: "top", normal: [0, 0, 1], points: [[c, c, h], [d, c, h], [d, d, h], [c, d, h]] },
  ];
  return facets
    .filter(({ normal }) => normal.reduce((sum, value, axis) => sum + value * toViewer[axis], 0) > 0)
    .map(({ shade, points }) => ({ shade, points: points.map(project) }));
}

// A piece of squares as a slab extruded from its cells' outline at z, with every raised square's cell origin on its top.
function pieceSolid(project, cells, origin, z) {
  const [[outline]] = unionParts(cells.map((cell) => cellSquare(cell, origin)));
  const slab = extrusionFaces(project, [outline], z, SQUARE.slab);
  const squares = [...cells]
    .sort(([columnA, rowA], [columnB, rowB]) => rowA - rowB || columnA - columnB)
    .map(([column, row]) => project([origin[0] + column * SQUARE.size, origin[1] + row * SQUARE.size, z + SQUARE.slab]));
  return { slab, squares };
}

const solidPoints = (faces) => [faces.top, ...faces.sides.map((side) => side.points)].flat();

const stackText = (blocks) => ({
  blocks, width: Math.ceil(Math.max(...blocks.map((block) => block.width))),
  height: blocks.reduce((sum, block) => sum + block.height, 0) + LABEL.lineGap * (blocks.length - 1),
});

// The foil sheet's outline from the wrapper's mouth to its torn right edge.
function foilOutline(length, depth) {
  const random = seededRandom(FOIL.seed), back = -FOIL.margin, front = depth + FOIL.margin;
  const torn = Array.from({ length: FOIL.tears + 1 }, (_, index) => [roundCoordinate(length + FOIL.margin + (random() - 0.5) * FOIL.tear), roundCoordinate(back + ((front - back) * index) / FOIL.tears)]);
  return [[0, back], ...torn, [0, front]];
}

export function layoutChocolateBar({ wholeLabel, total, unitValue, remainingLabel, segments, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const squareCount = Math.round(total / unitValue), rows = barRows(squareCount), columns = squareCount / rows;
  const counts = segments.map((segment) => Math.round(segment.value / unitValue));
  const leftCount = squareCount - counts.reduce((sum, count) => sum + count, 0);
  const left = sumAmounts([total, ...segments.map((segment) => -segment.value)]);
  const format = amountFormatter([total, unitValue, left, ...segments.map((segment) => segment.value)], { prefix, suffix }, localize.language);
  const squares = (count) => localize(count === 1 ? "{0} square" : "{0} squares", [count]);
  const wrap = (text, type, maxWidth) => wrapLines(text, { style: type, maxWidth, wordCap: Infinity, measureText });

  const wholeText = stackText([
    wrap(wholeLabel, style.title, LABEL.barWidth), wrap(format(total), TYPE_SCALE.bodyStrong, LABEL.barWidth),
    wrap(localize("{0} · 1 square = {1}", [squares(squareCount), format(unitValue)]), TYPE_SCALE.small, LABEL.barWidth),
  ]);
  const leftText = stackText([
    wrap(remainingLabel, style.title, LABEL.barWidth), wrap(format(left), TYPE_SCALE.bodyStrong, LABEL.barWidth),
    wrap(`${squares(leftCount)} · ${countShareText(leftCount, squareCount, localize.language)}`, TYPE_SCALE.small, LABEL.barWidth),
  ]);
  const pieceTexts = segments.map((segment, index) => stackText([
    wrap(segment.label, style.title, LABEL.width), wrap(format(segment.value), TYPE_SCALE.bodyStrong, LABEL.width),
    wrap(`${squares(counts[index])} · ${countShareText(counts[index], squareCount, localize.language)}`, TYPE_SCALE.small, LABEL.width),
  ]));

  const s = SQUARE.size, depth = rows * s, length = columns * s;
  const barCells = pieceCells(leftCount, rows, false);
  const eatenCells = pieceCells(squareCount, rows, false).slice(leftCount);
  const pieceBack = depth + FOIL.margin + PILE.gap, pieceFront = pieceBack + depth;

  // Each piece's slot across the page holds its silhouette and its label under its front face; slots run left to right
  // from a start that centers the row under the bar.
  const slots = counts.map((count, index) => {
    const cells = pieceCells(count, rows, true), width = Math.ceil(count / rows) * s;
    const silhouette = [pieceBack * VIEW.v[0] + depth * VIEW.v[0], width + pieceBack * VIEW.v[0]];
    const labelCenter = width / 2 + pieceFront * VIEW.v[0], labelHalf = pieceTexts[index].width / 2;
    const from = Math.min(silhouette[0], labelCenter - labelHalf), to = Math.max(silhouette[1], labelCenter + labelHalf);
    return { cells, width, from, to, labelCenter };
  });
  const rowWidth = slots.reduce((sum, slot) => sum + slot.to - slot.from, 0) + PILE.spread * (slots.length - 1);
  const barCenter = (length + depth * VIEW.v[0] - WRAPPER.length) / 2;
  let cursor = barCenter - rowWidth / 2;
  const pieces = slots.map((slot) => {
    const u = cursor - slot.from;
    cursor += slot.to - slot.from + PILE.spread;
    return { ...slot, u };
  });

  const build = (project) => {
    const wrapperAt = [-WRAPPER.length, -FOIL.margin - WRAPPER.margin, 0], wrapperSize = [WRAPPER.length, depth + 2 * (FOIL.margin + WRAPPER.margin), WRAPPER.height];
    const wrapper = boxFaces(project, wrapperAt, wrapperSize);
    const mouthBack = wrapperAt[1] + WRAPPER.wall, mouthFront = wrapperAt[1] + wrapperSize[1] - WRAPPER.wall;
    const mouth = [[0, mouthBack, WRAPPER.wall], [0, mouthFront, WRAPPER.wall], [0, mouthFront, WRAPPER.height - WRAPPER.wall], [0, mouthBack, WRAPPER.height - WRAPPER.wall]].map(project);
    const foil = extrusionFaces(project, [foilOutline(length, depth)], 0, FOIL.height);
    const imprints = eatenCells.map((cell) => cellSquare(cell, [0, 0]).map(([u, v], corner) => {
      const inset = SQUARE.groove;
      return project([u + (corner === 0 || corner === 3 ? inset : -inset), v + (corner < 2 ? inset : -inset), FOIL.height]);
    }));
    const bar = leftCount ? pieceSolid(project, barCells, [0, 0], FOIL.height) : null;
    const solidHeight = SQUARE.slab + SQUARE.rise;
    const shadowOf = (footprints, z) => unionParts(footprints.map((footprint) => castShadow(project, footprint, z, solidHeight))).map(([outer]) => outer);
    const wrapperFootprint = [[wrapperAt[0], wrapperAt[1]], [0, wrapperAt[1]], [0, wrapperAt[1] + wrapperSize[1]], [wrapperAt[0], wrapperAt[1] + wrapperSize[1]]];
    const shadows = [
      { kind: "cast", points: castShadow(project, wrapperFootprint, 0, WRAPPER.height) },
      { kind: "contact", points: contactShadow(project, wrapperFootprint, 0, 2) },
    ];
    const foilShadows = bar ? shadowOf(columnFootprints(barCells, [0, 0]), FOIL.height).map((points) => ({ kind: "cast", points })) : [];
    const pieceSolids = pieces.map((piece) => {
      const footprints = columnFootprints(piece.cells, [piece.u, pieceBack]);
      shadows.push(...shadowOf(footprints, 0).map((points) => ({ kind: "cast", points })));
      shadows.push(...unionParts(footprints.map((footprint) => contactShadow(project, footprint, 0, 2))).map(([outer]) => ({ kind: "contact", points: outer })));
      return pieceSolid(project, piece.cells, [piece.u, pieceBack], 0);
    });
    const pillowReach = SQUARE.slab + SQUARE.rise;
    const solids = [...wrapper.top, ...wrapper.left, ...wrapper.right, ...solidPoints(foil), ...(bar ? solidPoints(bar.slab) : []), ...pieceSolids.flatMap((piece) => solidPoints(piece.slab))];
    const barTop = Math.min(...[wrapper.top, foil.top].flat().map(([, y]) => y), ...(bar ? bar.squares.map(([, y]) => y - pillowReach) : []));
    const pieceBottom = Math.max(...pieceSolids.flatMap((piece) => solidPoints(piece.slab)).map(([, y]) => y));

    const labelY = pieceBottom + LABEL.gap;
    const pieceLabels = pieces.map((piece, index) => ({ text: pieceTexts[index], x: project([piece.u + piece.width / 2, pieceFront, 0])[0], y: labelY }));
    const wholeX = Math.min(...wrapper.top.map(([x]) => x));
    const wholeLabelPlace = { text: wholeText, x: wholeX, y: barTop - LABEL.gap - wholeText.height };
    const breakX = project([Math.ceil(leftCount / rows) * s, 0, FOIL.height])[0];
    const leftX = Math.max(wholeX + wholeText.width + LABEL.spread, breakX - leftText.width);
    const leftLabel = { text: leftText, x: leftX, y: barTop - LABEL.gap - leftText.height };
    const labelPoints = [...pieceLabels.map((label) => [label, label.x - label.text.width / 2]), [wholeLabelPlace, wholeLabelPlace.x], [leftLabel, leftLabel.x]]
      .flatMap(([label, x]) => [[x, label.y], [x + label.text.width, label.y + label.text.height]]);
    const points = [...solids, ...[...shadows, ...foilShadows].flatMap((shadow) => shadow.points), ...labelPoints];
    const bounds = { minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)) };
    return { wrapper, mouth, foil, imprints, bar, pieceSolids, shadows, foilShadows, pieceLabels, wholeLabel: wholeLabelPlace, leftLabel, bounds };
  };
  const draft = build(projectAt(0, 0)).bounds;
  const scene = build(projectAt(Math.ceil(padding - draft.minX), Math.ceil(padding - draft.minY)));
  return { ...scene, pillow: pillowFacets(), width: evenCeil(scene.bounds.maxX + padding), height: evenCeil(scene.bounds.maxY + padding) };
}

function TextStack({ text, x, y, anchor, colors }) {
  let top = y;
  return <g>
    {text.blocks.map((block, index) => {
      const at = top;
      top += block.height + LABEL.lineGap;
      return <TextLines key={index} textLines={block} x={x} y={roundCoordinate(at)} anchor={anchor} textColor={colors[index]} />;
    })}
  </g>;
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

export function ChocolateBarBody({ layout, options }) {
  const theme = useTheme();
  const dark = theme.mode === "dark" ? theme.colors.surface : theme.colors.strong, light = theme.mode === "dark" ? theme.colors.strong : theme.colors.surface;
  const cocoa = mixHex(mixHex(paletteColor("amber"), STATUS_TONES.negative, COCOA.rose), dark, COCOA.dark);
  const wrapperColor = options.accent ?? theme.colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const facetFill = {
    top: mixHex(cocoa, light, 0.3), side: mixHex(cocoa, light, 0.16), back: mixHex(cocoa, light, 0.4),
    front: cocoa, right: mixHex(cocoa, dark, 0.14),
  };
  const pillowId = scopedId("chocolate-square", [cocoa, layout.pillow.map((facet) => facet.points).flat()]);
  const square = ([x, y], index) => <use key={index} href={`#${pillowId}`} transform={`translate(${x} ${y})`} />;
  const piece = (solid) => <g>
    <StyleSolid faces={solid.slab} color={mixHex(cocoa, dark, COCOA.slab)} treatment={paint} />
    {solid.squares.map(square)}
  </g>;
  const textColors = [theme.colors.strong, accentShade(cocoa, theme), theme.colors.muted];
  return <g>
    <defs>
      <g id={pillowId}>
        {layout.pillow.map((facet, index) => <polygon key={index} points={pointList(facet.points)} fill={facetFill[facet.shade]} />)}
      </g>
    </defs>
    {layout.shadows.map((shadow, index) => <SolidShadow key={index} kind={shadow.kind} points={shadow.points} />)}
    <StyleSolid faces={layout.wrapper} color={wrapperColor} treatment={paint} />
    <polygon points={pointList(layout.mouth)} fill={mixHex(wrapperColor, dark, 0.6)} />
    <StyleSolid faces={layout.foil} color={theme.colors.line} treatment={paint} />
    {layout.imprints.map((imprint, index) => <polygon key={index} points={pointList(imprint)} fill="none" stroke={mixHex(theme.colors.line, dark, 0.35)} strokeWidth={1} strokeDasharray="3 2" />)}
    {layout.foilShadows.map((shadow, index) => <SolidShadow key={index} kind={shadow.kind} points={shadow.points} />)}
    {layout.bar && piece(layout.bar)}
    {layout.pieceSolids.map((solid, index) => <g key={index}>{piece(solid)}</g>)}
    <TextStack text={layout.wholeLabel.text} x={layout.wholeLabel.x} y={layout.wholeLabel.y} anchor="start" colors={[theme.colors.strong, theme.colors.body, theme.colors.muted]} />
    <TextStack text={layout.leftLabel.text} x={layout.leftLabel.x} y={layout.leftLabel.y} anchor="start" colors={textColors} />
    {layout.pieceLabels.map((label, index) => <TextStack key={index} text={label.text} x={label.x} y={label.y} anchor="middle" colors={textColors} />)}
  </g>;
}
