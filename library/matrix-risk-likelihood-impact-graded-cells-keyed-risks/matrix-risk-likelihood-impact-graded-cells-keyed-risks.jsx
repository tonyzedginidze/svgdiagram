import React from "react";
import {
  BADGE_SIZES, Badge, Connector, LegendItem, Pill, STATUS_TONES, Surface, TYPE_SCALE, TextFitError, TextLines, evenCeil, measureBadgeLabel, measureLegendItem,
  measurePill, mixHex, roundCoordinate, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";
import { ROUTE, arrangeCell, routeMoves, slotBlockSize } from "./move-routes.js";

// Ratings are supplied from least to most severe, so their tones run from the positive to the negative status tone,
// through the warning tone with three ratings and through warning and its midpoint toward negative with four.
const RATING_TONES = Object.freeze({
  2: [STATUS_TONES.positive, STATUS_TONES.negative],
  3: [STATUS_TONES.positive, STATUS_TONES.warning, STATUS_TONES.negative],
  4: [STATUS_TONES.positive, STATUS_TONES.warning, mixHex(STATUS_TONES.warning, STATUS_TONES.negative, 0.5), STATUS_TONES.negative],
});
// Cells are tiles washed in their rating's tone (fade toward the surface) that hold their markers in a block of slots,
// inset from the edge, at least minSize and up to maxSize so the grid stands as tall as the register beside it. When a
// move has no clear route, every cell grows by growth, at most growthSteps times, and the growth widens the gaps between
// its markers so moves can pass between them. The axis level names sit headGap left of the rows and under the
// columns, wrapped at headWidth.
const CELL = Object.freeze({ minSize: 80, maxSize: 104, gap: 4, inset: 10, fade: 0.68, headWidth: 120, headGap: 10, wordCap: 220, growth: 12, growthSteps: 8 });
// A marker is a short-code badge: solid where the entry is assessed, tinted where it is expected after treatment. A move
// stops arrowGap short of both markers.
const MARKER = Object.freeze({ size: "sm", extent: BADGE_SIZES.sm.badgeSize, gap: 10, arrowGap: 3 });
// The register lists every entry beside the grid in rows: its marker, its label wrapped at labelWidth (widening to wordCap
// for one long word), and in a column ratingGap past the widest label its rating pills, the residual one after an arrow
// of arrowWidth.
const REGISTER = Object.freeze({ gridGap: 32, labelGap: 10, labelWidth: 260, wordCap: 340, ratingGap: 16, pillGap: 6, rowGap: 10, arrowWidth: 18 });
// The legend under the grid keys the rating tones and, when entries move, the two marker kinds.
const LEGEND = Object.freeze({ itemGap: 20, maxLabel: 160, keyGap: 8, gridGap: 4 });

function ratingTones(levelNames, theme) {
  return new Map(levelNames.map((name, index) => {
    const tone = RATING_TONES[levelNames.length][index];
    return [name, { tone, fill: mixHex(tone, theme.colors.surface, CELL.fade) }];
  }));
}

// Places every cell's markers and routes every move for cells of size grown by growth, in coordinates from the grid's
// top-left corner; null when a move has no clear route at this size.
function placeMoves({ entries, occupants, rowIndex, columnIndex, rowCount, columnCount }, size, growth) {
  const pitch = size + CELL.gap;
  const origin = ({ row, column }) => [columnIndex.get(column) * pitch, (rowCount - 1 - rowIndex.get(row)) * pitch];
  const middle = (position) => origin(position).map((value) => value + size / 2);
  const markers = [...occupants.values()].flatMap(({ position, list }) => arrangeCell(list.map((marker) => {
    const entry = entries[marker.index];
    return { ...marker, partner: entry.residual && middle(marker.residual ? entry : entry.residual) };
  }), { center: middle(position), extent: MARKER.extent, gap: MARKER.gap, spread: growth }));
  const markerOf = (index, residual) => markers.find((marker) => marker.index === index && marker.residual === residual);
  const cellOrder = ({ row, column }) => [rowIndex.get(row), columnIndex.get(column)];
  const moves = entries.flatMap((entry, index) => (entry.residual ? [{ index, from: markerOf(index, false), to: markerOf(index, true), order: [...cellOrder(entry), ...cellOrder(entry.residual), index] }] : []))
    .sort((a, b) => {
      const at = a.order.findIndex((value, index) => value !== b.order[index]);
      return at === -1 ? 0 : a.order[at] - b.order[at];
    })
    .map((move) => ({ ...move, start: move.from.center, end: move.to.center }));
  const bounds = { width: columnCount * pitch - CELL.gap, height: rowCount * pitch - CELL.gap };
  const routes = routeMoves(moves, { markers, extent: MARKER.extent, size, bounds, trim: MARKER.extent / 2 + MARKER.arrowGap });
  return routes && { markers, routes };
}

export function layoutRiskMatrix({ yAxis, xAxis, levelNames, cells, entries, currentLabel, targetLabel }, measureText, options) {
  const { padding, gap, textScale } = styleGeometry(options), style = styleText(options);
  const headStyle = TYPE_SCALE.smallStrong;
  const rowCount = yAxis.levelNames.length, columnCount = xAxis.levelNames.length;
  const rowIndex = new Map(yAxis.levelNames.map((name, index) => [name, index]));
  const columnIndex = new Map(xAxis.levelNames.map((name, index) => [name, index]));
  const cellKey = ({ row, column }) => JSON.stringify([row, column]);
  const ratingOf = new Map(cells.map((cell) => [cellKey(cell), cell.level]));
  const occupants = new Map();
  const occupy = (position, marker) => {
    const key = cellKey(position);
    if (!occupants.has(key)) occupants.set(key, { position, list: [] });
    occupants.get(key).list.push(marker);
  };
  entries.forEach((entry, index) => {
    occupy(entry, { index, residual: false });
    if (entry.residual) occupy(entry.residual, { index, residual: true });
  });
  const badges = new Map(entries.map((entry) => [entry.id, measureBadgeLabel(entry.id, { size: MARKER.size, measureText })]));
  const pillFor = (name) => measurePill(name, { size: "sm", measureText });
  const register = entries.map((entry) => {
    const label = wrapLines(entry.label, { style: style.title, maxWidth: REGISTER.labelWidth * textScale, wordCap: REGISTER.wordCap * textScale, measureText });
    const pills = [entry, ...(entry.residual ? [entry.residual] : [])].map((position) => ({ level: ratingOf.get(cellKey(position)), pill: pillFor(ratingOf.get(cellKey(position))) }));
    const pillsWidth = pills.reduce((sum, { pill }) => sum + pill.width, 0) + (pills.length - 1) * (REGISTER.arrowWidth + REGISTER.pillGap * 2);
    const labelTop = roundCoordinate((MARKER.extent - label.height / label.lines.length) / 2);
    return { entry, label, labelTop, pills, pillsWidth, height: Math.max(MARKER.extent, labelTop + label.height) };
  });
  const ratingX = MARKER.extent + REGISTER.labelGap + Math.max(...register.map((row) => row.label.width)) + REGISTER.ratingGap;
  const registerHeight = register.reduce((sum, row) => sum + row.height, 0) + (register.length - 1) * REGISTER.rowGap;
  const rowHeads = yAxis.levelNames.map((name) => wrapLines(name, { style: headStyle, maxWidth: CELL.headWidth, wordCap: CELL.wordCap * textScale, measureText }));
  const busiest = Math.max(...[...occupants.values()].map(({ list }) => list.length));
  const fillsRegister = Math.floor(Math.min(CELL.maxSize, (registerHeight + CELL.gap) / rowCount - CELL.gap) / 2) * 2;
  const naturalSize = Math.max(CELL.minSize, fillsRegister, slotBlockSize(busiest, { extent: MARKER.extent, gap: MARKER.gap }) + CELL.inset * 2);
  const columnHeads = xAxis.levelNames.map((name) => wrapLines(name, { style: headStyle, maxWidth: naturalSize, wordCap: CELL.wordCap * textScale, measureText }));
  const baseSize = evenCeil(Math.max(naturalSize, ...columnHeads.map((head) => head.width)));
  const grid = { entries, occupants, rowIndex, columnIndex, rowCount, columnCount };
  let size = baseSize, placed = placeMoves(grid, size, 0);
  for (let step = 1; !placed && step <= CELL.growthSteps; step++) placed = placeMoves(grid, size = baseSize + step * CELL.growth, step * CELL.growth);
  if (!placed) throw new TextFitError("The moves to residual cells cannot all be drawn clear of the other markers: too many cross the same crowded cells. Keep residual positions for the entries the request treats as most important");
  const rowHeadWidth = Math.max(...rowHeads.map((head) => head.width));
  const pitch = size + CELL.gap;
  const gridWidth = columnCount * pitch - CELL.gap, gridHeight = rowCount * pitch - CELL.gap;
  const yCaption = wrapEyebrow(yAxis.label, { maxWidth: rowHeadWidth + CELL.headGap + gridWidth, measureText });
  const gridLeft = padding + rowHeadWidth + CELL.headGap, gridTop = padding + yCaption.height + CELL.headGap;
  const gridRight = gridLeft + gridWidth, gridBottom = gridTop + gridHeight;
  const shift = ([x, y]) => [roundCoordinate(gridLeft + x), roundCoordinate(gridTop + y)];
  const tiles = cells.map((cell) => {
    const [x, y] = shift([columnIndex.get(cell.column) * pitch, (rowCount - 1 - rowIndex.get(cell.row)) * pitch]);
    return { ...cell, x, y };
  });
  const markers = placed.markers.map(({ index, residual, center }) => {
    const [x, y] = shift(center.map((value) => value - MARKER.extent / 2));
    return { index, residual, id: entries[index].id, x, y };
  });
  const moves = placed.routes.map(({ index, route }) => {
    const id = entries[index].id;
    if (!route.arc) return { id, first: shift(route.first), last: shift(route.last) };
    const [cx, cy] = shift([route.arc.cx, route.arc.cy]);
    return { id, arc: { ...route.arc, cx, cy }, forward: route.forward };
  });
  const registerX = gridRight + REGISTER.gridGap, registerWidth = ratingX + Math.max(...register.map((row) => row.pillsWidth));
  let cursor = gridTop;
  register.forEach((row) => { row.y = cursor; cursor += row.height + REGISTER.rowGap; });
  const registerBottom = cursor - REGISTER.rowGap;
  const columnHeadTop = gridBottom + CELL.headGap, columnHeadHeight = Math.max(...columnHeads.map((head) => head.height));
  const xCaption = wrapEyebrow(xAxis.label, { maxWidth: gridWidth, measureText });
  const xCaptionTop = columnHeadTop + columnHeadHeight + CELL.headGap;
  const legendItems = levelNames.map((name) => ({ kind: "rating", name, item: measureLegendItem({ label: name }, { size: "sm", maxWidth: LEGEND.maxLabel, measureText, style: { title: TYPE_SCALE.small, description: TYPE_SCALE.small } }) }));
  const keyLabel = (label) => wrapLines(label, { style: TYPE_SCALE.small, maxWidth: LEGEND.maxLabel, measureText });
  const markerKeys = currentLabel === undefined ? [] : [{ residual: false, label: keyLabel(currentLabel) }, { residual: true, label: keyLabel(targetLabel) }]
    .map((key) => ({ ...key, width: MARKER.extent + LEGEND.keyGap + key.label.width, height: Math.max(MARKER.extent, key.label.height) }));
  const legendTop = Math.max(xCaptionTop + xCaption.height, registerBottom) + gap + LEGEND.gridGap;
  const legendHeight = Math.max(...legendItems.map(({ item }) => item.height), ...markerKeys.map((key) => key.height));
  let legendCursor = padding;
  const legend = [...legendItems.map((entry) => ({ ...entry, width: entry.item.width })), ...markerKeys.map((key) => ({ ...key, kind: "marker" }))].map((entry) => {
    const placedEntry = { ...entry, x: legendCursor };
    legendCursor += entry.width + LEGEND.itemGap;
    return placedEntry;
  });
  const legendRight = legendCursor - LEGEND.itemGap;
  return {
    padding, size, rowHeads, columnHeads, yCaption, xCaption, xCaptionTop, gridLeft, gridWidth, columnHeadTop,
    rowHeadTops: yAxis.levelNames.map((name, index) => roundCoordinate(gridTop + (rowCount - 1 - index) * pitch + (size - rowHeads[index].height) / 2)),
    tiles, markers, moves, badges, ratingX, keyId: entries.find((entry) => entry.residual)?.id, register, registerX, legend, legendTop, legendHeight, levelNames,
    width: evenCeil(Math.max(registerX + registerWidth, legendRight) + padding),
    height: evenCeil(legendTop + legendHeight + padding),
  };
}

export function RiskMatrixBody({ layout: l }) {
  const theme = useTheme(), tones = ratingTones(l.levelNames, theme);
  const ink = theme.colors.strong;
  const marker = (m, key) => <Badge key={key} label={l.badges.get(m.id)} size={MARKER.size} x={m.x} y={m.y} shell={false} color={ink} variant={m.residual ? "tint" : "solid"} />;
  const move = (m) => m.arc
    ? <Connector key={m.id} route="arc" arc={m.arc} head={m.forward} startHead={!m.forward} dash="dashed" lineWidth={ROUTE.lineWidth} color={ink} />
    : <Connector key={m.id} x1={m.first[0]} y1={m.first[1]} x2={m.last[0]} y2={m.last[1]} head dash="dashed" lineWidth={ROUTE.lineWidth} color={ink} />;
  return <g>
    <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <TextLines textLines={l.yCaption} x={l.padding} y={l.padding} textColor={theme.colors.muted} />
    {l.rowHeads.map((head, index) => <TextLines key={index} textLines={head} x={l.gridLeft - CELL.headGap} y={l.rowHeadTops[index]} anchor="end" textColor={theme.colors.strong} />)}
    {l.columnHeads.map((head, index) => <TextLines key={index} textLines={head} x={roundCoordinate(l.gridLeft + index * (l.size + CELL.gap) + l.size / 2)} y={l.columnHeadTop} anchor="middle" textColor={theme.colors.strong} />)}
    <TextLines textLines={l.xCaption} x={roundCoordinate(l.gridLeft + l.gridWidth / 2)} y={l.xCaptionTop} anchor="middle" textColor={theme.colors.muted} />
    {l.tiles.map((tile) => <Surface key={`${tile.row}|${tile.column}`} x={tile.x} y={tile.y} width={l.size} height={l.size} fill={tones.get(tile.level).fill} border={false} radius={theme.radius / 2} lift={false} finish="flat" />)}
    {l.moves.map(move)}
    {l.markers.map((m) => marker(m, `${m.id}|${m.residual}`))}
    {l.register.map((row) => {
      let pillX = l.registerX + l.ratingX;
      return <g key={row.entry.id}>
        {marker({ id: row.entry.id, residual: false, x: l.registerX, y: row.y }, "badge")}
        <TextLines textLines={row.label} x={l.registerX + MARKER.extent + REGISTER.labelGap} y={row.y + row.labelTop} textColor={theme.colors.strong} />
        {row.pills.map(({ level, pill }, index) => {
          const x = pillX, pillY = roundCoordinate(row.y + (MARKER.extent - pill.height) / 2);
          pillX += pill.width + REGISTER.pillGap * 2 + REGISTER.arrowWidth;
          return <g key={index}>
            {index > 0 && <Connector x1={x - REGISTER.pillGap - REGISTER.arrowWidth} y1={pillY + pill.height / 2} x2={x - REGISTER.pillGap} y2={pillY + pill.height / 2} head lineWidth={ROUTE.lineWidth} color={theme.colors.muted} />}
            <Pill pill={pill} x={x} y={pillY} variant="tint" color={tones.get(level).tone} />
          </g>;
        })}
      </g>;
    })}
    {l.legend.map((entry) => entry.kind === "rating"
      ? <LegendItem key={`rating|${entry.name}`} legendItem={entry.item} x={entry.x} y={roundCoordinate(l.legendTop + (l.legendHeight - entry.item.height) / 2)} color={tones.get(entry.name).fill} swatchBorder={false} />
      : <g key={`marker|${entry.residual}`}>
        {marker({ id: l.keyId, residual: entry.residual, x: entry.x, y: roundCoordinate(l.legendTop + (l.legendHeight - MARKER.extent) / 2) }, "key")}
        <TextLines textLines={entry.label} x={entry.x + MARKER.extent + LEGEND.keyGap} y={roundCoordinate(l.legendTop + (l.legendHeight - entry.label.height) / 2)} textColor={theme.colors.strong} />
      </g>)}
  </g>;
}
