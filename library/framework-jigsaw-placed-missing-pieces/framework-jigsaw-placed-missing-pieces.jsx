import React from "react";
import {
  englishLabels,
  LegendItem, Surface, TextLines, TYPE_SCALE, evenCeil, measureLegendItem, mixHex, roundCoordinate, scopedId, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Piece counts that fill a rectangle, with the columns each one takes.
const COLUMNS = Object.freeze({ 6: 3, 8: 4, 9: 3, 10: 5, 12: 4 });
export const JIGSAW_COUNTS = Object.freeze(Object.keys(COLUMNS).map(Number));

// One cell of the puzzle before its tabs.
const CELL = Object.freeze({ width: 150, height: 128 });
// A tab: the half-width of its neck, the radius and center height of its head, the fillet into the neck, and the
// samples around the head.
const TAB = Object.freeze({ neck: 8, radius: 12.5, rise: 18, fillet: 5, samples: 26 });
const TAB_REACH = TAB.rise + TAB.radius;
// The tray under the puzzle: its rim around the pieces and corner radius.
const TRAY = Object.freeze({ rim: 14, radius: 16, lip: 3 });
// A missing piece hovers over its slot: its shift, its tilt in degrees, and the offset of the shadow it casts.
const LIFT = Object.freeze({ x: 11, y: -15, tilt: -7, shadowX: 7, shadowY: 10, room: 30 });
const TEXT = Object.freeze({ maxWidth: CELL.width - 2 * (TAB_REACH + 5), wordCap: 220, maxLines: 3 });
const KEY = Object.freeze({ top: 18, gap: 22, maxWidth: 200 });
const PADDING = 24;

function labelCellSize(labels) {
  const angle = LIFT.tilt * Math.PI / 180;
  const cos = Math.cos(angle), sin = Math.abs(Math.sin(angle));
  const labelWidth = Math.max(...labels.map(({ width, height }) => Math.max(width, width * cos + height * sin)));
  const labelHeight = Math.max(...labels.map(({ width, height }) => Math.max(height, height * cos + width * sin)));
  let width = CELL.width, height = CELL.height;
  for (;;) {
    const pieceWidth = width * cos + height * sin + 2 * TAB_REACH * (cos + sin);
    const pieceHeight = height * cos + width * sin + 2 * TAB_REACH * (cos + sin);
    const nextWidth = evenCeil(Math.max(width, labelWidth + pieceWidth - width + 2 * (Math.abs(LIFT.x) + LIFT.shadowX + 2)));
    const nextHeight = evenCeil(Math.max(height, labelHeight + pieceHeight - height + 2 * (Math.abs(LIFT.y) + LIFT.shadowY + 2)));
    if (nextWidth === width && nextHeight === height) return { width, height };
    width = nextWidth;
    height = nextHeight;
  }
}

// The outline of one edge from a corner along a unit direction, bulging by sign along the outward normal: a tab (1),
// a socket (-1) or a straight border (0).
function edgePoints([x, y], [dx, dy], length, sign) {
  const at = (along, out) => [x + along * dx + sign * out * dy, y + along * dy - sign * out * dx];
  if (!sign) return [at(0, 0)];
  const middle = length / 2;
  const fillet = (side) => Array.from({ length: 5 }, (_, index) => {
    const t = index / 4, start = middle + side * (TAB.neck + TAB.fillet), corner = middle + side * TAB.neck;
    return at((1 - t) ** 2 * start + 2 * t * (1 - t) * corner + t * t * corner, t * t * TAB.fillet);
  });
  const opening = Math.asin(TAB.neck / TAB.radius);
  const head = Array.from({ length: TAB.samples + 1 }, (_, index) => {
    const angle = -opening - ((2 * Math.PI - 2 * opening) * index) / TAB.samples;
    return at(middle + TAB.radius * Math.sin(angle), TAB.rise - TAB.radius * Math.cos(angle));
  });
  return [at(0, 0), ...fillet(-1), ...head, ...fillet(1).reverse()];
}

// Which way the tab on a shared edge points, alternating like a checkerboard: 1 toward the later cell.
const tabToward = (column, row, vertical) => ((column + row) % 2 === (vertical ? 0 : 1) ? 1 : -1);

function piecePath(column, row, columns, rows, cell) {
  const left = column * cell.width, top = row * cell.height, right = left + cell.width, bottom = top + cell.height;
  const edges = [
    { from: [left, top], direction: [1, 0], length: cell.width, sign: row === 0 ? 0 : -tabToward(column, row - 1, false) },
    { from: [right, top], direction: [0, 1], length: cell.height, sign: column === columns - 1 ? 0 : tabToward(column, row, true) },
    { from: [right, bottom], direction: [-1, 0], length: cell.width, sign: row === rows - 1 ? 0 : tabToward(column, row, false) },
    { from: [left, bottom], direction: [0, -1], length: cell.height, sign: column === 0 ? 0 : -tabToward(column - 1, row, true) },
  ];
  const points = edges.flatMap((edge) => edgePoints(edge.from, edge.direction, edge.length, edge.sign));
  return `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}Z`;
}

export function layoutJigsaw({ placedLabel, missingLabel, components }, measureText, localize = englishLabels) {
  const columns = COLUMNS[components.length], rows = components.length / columns;
  const labels = components.map((component) => wrapLines(component.label, { style: TYPE_SCALE.title, maxWidth: TEXT.maxWidth, wordCap: TEXT.wordCap, maxLines: TEXT.maxLines, measureText }));
  const cell = labelCellSize(labels);
  const board = { x: PADDING + TRAY.rim + LIFT.room / 2, y: PADDING + TRAY.rim + LIFT.room, width: columns * cell.width, height: rows * cell.height };
  const pieces = components.map((component, index) => {
    const column = index % columns, row = Math.floor(index / columns);
    return {
      index, column, row, placed: component.placed, label: labels[index],
      path: piecePath(column, row, columns, rows, cell),
      centerX: column * cell.width + cell.width / 2,
      centerY: row * cell.height + cell.height / 2,
    };
  });
  const tray = { x: board.x - TRAY.rim, y: board.y - TRAY.rim, width: board.width + 2 * TRAY.rim, height: board.height + 2 * TRAY.rim };

  const placedCount = components.filter((component) => component.placed).length;
  const legend = [
    { state: "placed", item: measureLegendItem({ label: localize("{0} · {1} of {2}", [placedLabel, placedCount, components.length]) }, { size: "sm", maxWidth: KEY.maxWidth, measureText }) },
    { state: "missing", item: measureLegendItem({ label: `${missingLabel} · ${components.length - placedCount}` }, { size: "sm", maxWidth: KEY.maxWidth, measureText }) },
  ];
  const keyTop = tray.y + tray.height + KEY.top;
  let cursor = tray.x;
  const legendItems = legend.map(({ state, item }) => {
    const x = cursor;
    cursor += item.width + KEY.gap;
    return { state, item, x, y: keyTop };
  });
  const keyHeight = Math.max(...legend.map(({ item }) => item.height));

  return {
    width: evenCeil(Math.max(tray.x + tray.width + LIFT.room, cursor - KEY.gap) + PADDING),
    height: evenCeil(keyTop + keyHeight + PADDING),
    board, tray, pieces, legendItems,
  };
}

function PieceLabel({ piece, color }) {
  return <TextLines textLines={piece.label} x={roundCoordinate(piece.centerX)} y={roundCoordinate(piece.centerY - piece.label.height / 2)} anchor="middle" textColor={color} />;
}

export function JigsawBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const [light, dark] = theme.mode === "dark" ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const { board, tray, pieces } = layout;

  const fills = [accent, mixHex(accent, light, 0.16)];
  const seam = mixHex(accent, dark, 0.3);
  const trayFill = mixHex(colors.edge, colors.surface, 0.35);
  const recess = mixHex(colors.edge, colors.line, 0.55);
  const recessShade = mixHex(recess, dark, 0.14);
  const loose = mixHex(colors.surface, colors.soft, 0.4);
  const clipOf = (piece) => scopedId("jigsaw-piece", [piece.path]);
  const gradientOf = (fill) => scopedId("jigsaw-fill", [fill, light]);
  const lifted = (piece) => `translate(${LIFT.x} ${LIFT.y}) rotate(${LIFT.tilt} ${roundCoordinate(piece.centerX)} ${roundCoordinate(piece.centerY)})`;
  const placed = pieces.filter((piece) => piece.placed), missing = pieces.filter((piece) => !piece.placed);

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <defs>
      {pieces.map((piece) => <clipPath key={piece.index} id={clipOf(piece)}><path d={piece.path} /></clipPath>)}
      {[...fills, loose].map((fill) => <linearGradient key={fill} id={gradientOf(fill)} x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor={mixHex(fill, light, 0.2)} /><stop offset={1} stopColor={fill} />
      </linearGradient>)}
    </defs>

    <rect x={tray.x} y={tray.y + TRAY.lip} width={tray.width} height={tray.height} rx={TRAY.radius} fill={mixHex(colors.line, colors.muted, 0.2)} />
    <rect x={tray.x} y={tray.y} width={tray.width} height={tray.height} rx={TRAY.radius} fill={trayFill} stroke={colors.edge} strokeWidth={1} />

    <g transform={`translate(${board.x} ${board.y})`}>
      {missing.map((piece) => <g key={piece.index} clipPath={`url(#${clipOf(piece)})`}>
        <path d={piece.path} fill={recess} />
        <path d={piece.path} fill="none" stroke={recessShade} strokeWidth={7} transform="translate(2 3)" />
      </g>)}
      {placed.map((piece) => <g key={piece.index}>
        <path d={piece.path} fill={`url(#${gradientOf(fills[(piece.column + piece.row) % 2])})`} />
        <g clipPath={`url(#${clipOf(piece)})`}>
          <path d={piece.path} fill="none" stroke={light} strokeOpacity={0.4} strokeWidth={2.5} transform="translate(1 1.5)" />
        </g>
        <path d={piece.path} fill="none" stroke={seam} strokeWidth={1} strokeLinejoin="round" />
        <PieceLabel piece={piece} color={textOn(fills[(piece.column + piece.row) % 2])} />
      </g>)}
      {missing.map((piece) => <g key={piece.index}>
        {theme.mode === "dark" ? null : <path d={piece.path} fill={dark} opacity={0.16} transform={`translate(${LIFT.shadowX} ${LIFT.shadowY}) ${lifted(piece)}`} />}
        <g transform={lifted(piece)}>
          <path d={piece.path} fill={`url(#${gradientOf(loose)})`} stroke={colors.line} strokeWidth={1.5} strokeLinejoin="round" />
          <PieceLabel piece={piece} color={colors.strong} />
        </g>
      </g>)}
    </g>

    {layout.legendItems.map(({ state, item, x, y }) => <LegendItem key={state} legendItem={item} x={x} y={y} color={state === "placed" ? accent : loose} swatchBorder={state === "missing"} />)}
  </g>;
}
