import React from "react";
import {
  englishLabels,
  ColorScale, LegendItem, Surface, TYPE_SCALE, TextLines, amountFormatter, evenCeil, measureColorScale, measureLegendItem, measureLines, mixHex, roundCoordinate, styleGeometry, textOn, useTheme, valuePosition,
} from "svgdiagram-ai/kit";

// Every place is one square tile, all the same size: the side fits the widest code and value with their inset. The
// lowest value takes the faintest tint of the accent (FADE is its share toward the card surface), the highest the
// accent itself.
const TILE = Object.freeze({ minSide: 52, gap: 4, inset: 8, lineGap: 1 });
// The range key and the no-data mark share one row, set into the map's largest empty block of tile positions when it
// fits there with inset to spare, centered across the block on its first tile row, otherwise under the map; full names pack into aligned columns under everything.
const KEY = Object.freeze({ itemGap: 24, inset: 12, nameGap: 6, columnGap: 20, rowGap: 6 });
const FADE = 0.88;
const NO_DATA = "—";

function layoutNames(cells, contentWidth, measureText) {
  const entries = cells.map((cell) => ({ code: measureLines([cell.id], { style: TYPE_SCALE.smallStrong, measureText }), name: measureLines([cell.name], { style: TYPE_SCALE.small, measureText }) }));
  const codeWidth = Math.ceil(Math.max(...entries.map(({ code }) => code.width)));
  const entryWidth = codeWidth + KEY.nameGap + Math.ceil(Math.max(...entries.map(({ name }) => name.width)));
  const rowHeight = Math.ceil(Math.max(...entries.map(({ code, name }) => Math.max(code.height, name.height))));
  const columns = Math.max(1, Math.floor((contentWidth + KEY.columnGap) / (entryWidth + KEY.columnGap)));
  const rows = Math.ceil(entries.length / columns);
  // Column-major, so the names read down each column in the supplied order.
  const placed = entries.map((entry, index) => ({ ...entry, x: Math.floor(index / rows) * (entryWidth + KEY.columnGap), y: (index % rows) * (rowHeight + KEY.rowGap) }));
  return { entries: placed, codeWidth, width: Math.ceil(columns * entryWidth + (columns - 1) * KEY.columnGap), height: rows * rowHeight + (rows - 1) * KEY.rowGap };
}

// The largest all-empty rectangle of grid positions whose width, and whose first tile row, hold width × height plus
// the inset all round.
function emptyBlock(occupied, rowCount, columnCount, pitch, width, height) {
  if (pitch - TILE.gap < height + KEY.inset * 2) return null;
  let best = null;
  for (let top = 0; top < rowCount; top += 1) for (let left = 0; left < columnCount; left += 1) {
    for (let bottom = top; bottom < rowCount; bottom += 1) {
      let right = left;
      while (right < columnCount && ![...Array(bottom - top + 1).keys()].some((offset) => occupied.has(`${top + offset}:${right}`))) right += 1;
      if (right === left) break;
      const block = { top, left, width: (right - left) * pitch - TILE.gap, height: (bottom - top + 1) * pitch - TILE.gap };
      if (block.width >= width + KEY.inset * 2 && block.width * block.height > (best ? best.width * best.height : 0)) best = block;
    }
  }
  return best;
}

export function layoutTileMap({ cells, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding, gap } = styleGeometry(options);
  const values = cells.filter((cell) => cell.value !== undefined).map((cell) => cell.value);
  const lowest = Math.min(...values), highest = Math.max(...values);
  const format = amountFormatter(values, undefined, localize.language), formatUnit = amountFormatter(values, { prefix, suffix }, localize.language);
  const tiles = cells.map((cell) => ({
    ...cell,
    code: measureLines([cell.id], { style: TYPE_SCALE.bodyStrong, measureText }),
    amount: measureLines([cell.value === undefined ? NO_DATA : format(cell.value)], { style: TYPE_SCALE.small, measureText }),
    intensity: cell.value === undefined ? null : valuePosition(cell.value, lowest, highest),
  }));
  const side = evenCeil(Math.max(
    TILE.minSide,
    ...tiles.map(({ code, amount }) => Math.max(code.width, amount.width) + TILE.inset * 2),
    ...tiles.map(({ code, amount }) => code.height + TILE.lineGap + amount.height + TILE.inset * 2),
  ));
  const firstRow = Math.min(...cells.map((cell) => cell.row)), firstColumn = Math.min(...cells.map((cell) => cell.column));
  const rowCount = Math.max(...cells.map((cell) => cell.row)) - firstRow + 1, columnCount = Math.max(...cells.map((cell) => cell.column)) - firstColumn + 1;
  const pitch = side + TILE.gap;
  const mapWidth = columnCount * pitch - TILE.gap, mapHeight = rowCount * pitch - TILE.gap;
  const placed = tiles.map((tile) => ({ ...tile, x: padding + (tile.column - firstColumn) * pitch, y: padding + (tile.row - firstRow) * pitch }));

  const constant = lowest === highest;
  const constantKey = constant ? measureLegendItem({ label: formatUnit(lowest), description: localize("All values") }, {
    size: "sm", maxWidth: Math.max(160, measureLines([formatUnit(lowest)], { style: TYPE_SCALE.smallStrong, measureText }).width), measureText, style: { title: TYPE_SCALE.smallStrong, description: TYPE_SCALE.small },
  }) : null;
  const scale = constant ? null : measureColorScale({ low: formatUnit(lowest), high: formatUnit(highest) }, { measureText });
  const rangeKey = constantKey ?? scale;
  const missingKey = values.length < cells.length ? measureLines([localize("{0} No data", [NO_DATA])], { style: TYPE_SCALE.smallStrong, measureText }) : null;
  const keyHeight = Math.max(rangeKey.height, missingKey?.height ?? 0);
  const keyWidth = rangeKey.width + (missingKey ? KEY.itemGap + missingKey.width : 0);
  const occupied = new Set(cells.map((cell) => `${cell.row - firstRow}:${cell.column - firstColumn}`));
  const block = emptyBlock(occupied, rowCount, columnCount, pitch, keyWidth, keyHeight);
  const keyLeft = block ? roundCoordinate(padding + block.left * pitch + (block.width - keyWidth) / 2) : padding;
  const keyTop = block ? roundCoordinate(padding + block.top * pitch + (side - keyHeight) / 2) : padding + mapHeight + gap;
  const belowMap = block ? padding + mapHeight : keyTop + keyHeight;
  const contentWidth = Math.max(mapWidth, block ? 0 : keyWidth);
  const names = cells[0].name !== undefined ? layoutNames(cells, contentWidth, measureText) : null;
  const namesTop = belowMap + gap;
  return {
    padding, side, tiles: placed, scale, constantKey, keyLeft, keyTop, keyHeight, missingKey, missingKeyX: keyLeft + rangeKey.width + KEY.itemGap, names, namesTop,
    width: evenCeil(padding * 2 + Math.max(contentWidth, names?.width ?? 0)),
    height: evenCeil((names ? namesTop + names.height : belowMap) + padding),
  };
}

export function TileMapBody({ layout, options }) {
  const theme = useTheme();
  const { padding, side, tiles, scale, constantKey, keyLeft, keyTop, keyHeight, missingKey, missingKeyX, names, namesTop, width, height } = layout;
  const accent = options.accent ?? theme.colors.accent;
  const shade = (intensity) => mixHex(accent, theme.colors.surface, FADE * (1 - intensity));
  const radius = theme.radius / 2;
  const middle = (block) => roundCoordinate(keyTop + (keyHeight - block.height) / 2);
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {tiles.map((tile) => {
      const missing = tile.intensity === null;
      const fill = missing ? theme.colors.soft : shade(tile.intensity);
      const ink = missing ? theme.colors.strong : textOn(fill);
      const blockTop = roundCoordinate(tile.y + (side - tile.code.height - TILE.lineGap - tile.amount.height) / 2);
      return <g key={tile.id}>
        <Surface x={tile.x} y={tile.y} width={side} height={side} fill={fill} radius={radius} lift={false} finish="flat" {...(missing ? { dash: "dashed" } : { border: false })} />
        <TextLines textLines={tile.code} x={tile.x + side / 2} y={blockTop} anchor="middle" textColor={ink} />
        <TextLines textLines={tile.amount} x={tile.x + side / 2} y={blockTop + tile.code.height + TILE.lineGap} anchor="middle" textColor={missing ? theme.colors.muted : ink} />
      </g>;
    })}
    {constantKey
      ? <LegendItem legendItem={constantKey} x={keyLeft} y={middle(constantKey)} color={shade(0)} />
      : <ColorScale colorScale={scale} x={keyLeft} y={middle(scale)} lowColor={shade(0)} highColor={shade(1)} />}
    {missingKey && <TextLines textLines={missingKey} x={missingKeyX} y={middle(missingKey)} textColor={theme.colors.muted} />}
    {names && names.entries.map((entry, index) => <g key={index}>
      <TextLines textLines={entry.code} x={padding + entry.x} y={namesTop + entry.y} textColor={theme.colors.strong} />
      <TextLines textLines={entry.name} x={padding + entry.x + names.codeWidth + KEY.nameGap} y={namesTop + entry.y} textColor={theme.colors.muted} />
    </g>)}
  </g>;
}
